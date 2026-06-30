const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:3000';

function createRequestError(data, status) {
  const error = new Error(data.message ?? '请求失败');
  Object.assign(error, data);
  error.code = data.code ?? 0;
  error.errorCode = data.errorCode;
  error.status = status;
  error.retryAfterSeconds = data.retryAfterSeconds;
  return error;
}

export async function request(
  path,
  { method = 'GET', body = null, auth = true, timeoutMs = 20000 } = {}
) {
  const headers = {};
  if (body) {
    headers['content-type'] = 'application/json';
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body ? JSON.stringify(body) : null,
      signal: controller.signal
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw createRequestError(
        { message: '请求超时，请检查后端服务和数据库是否已启动', code: 0, errorCode: 'timeout' },
        408
      );
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.status === 204) {
    return null;
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw createRequestError(
      { message: '服务器返回格式错误', code: 0, errorCode: 'invalid_response' },
      response.status
    );
  }

  if (!Object.hasOwn(data, 'code')) {
    throw createRequestError(
      {
        message: data.error ?? data.message ?? '接口返回格式异常，缺少 code 字段',
        code: 0,
        errorCode: 'invalid_response'
      },
      response.status
    );
  }

  if (data.code !== 1) {
    throw createRequestError(data, response.status);
  }

  return data.data;
}
