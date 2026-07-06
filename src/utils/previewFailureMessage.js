const PREVIEW_FAILURE_MESSAGES = {
  content_blocked:
    '链接返回了验证页或无效正文，无法自动总结。系统已尝试多种抓取方式，你可以稍后重试，或手动填写收藏信息。',
  content_too_short: '未能提取到足够长的正文，可能页面需要登录或使用了特殊渲染。',
  http_404: '链接不存在或已被删除（404）。',
  http_403: '目标网站拒绝了访问（403）。',
  network_error: '网络请求失败，请检查链接是否可访问。',
  llm_not_configured: 'AI 模型未配置 API Key，请在 backend/.env 填写 LLM_API_KEY 或 KIMI_API_KEY 后重启后端。',
  llm_summary_failed: 'AI 总结服务暂时失败，你可以稍后重试，或先手动保存这个链接。',
  request_failed: '总结失败，请稍后重试。'
};

export function getPreviewFailureMessage(errorCode, fallbackMessage = '') {
  return PREVIEW_FAILURE_MESSAGES[errorCode] ?? fallbackMessage ?? PREVIEW_FAILURE_MESSAGES.request_failed;
}
