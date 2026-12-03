// Shared by the banner (client) and the root layout's pre-paint script (server)
export const API_BANNER_STORAGE_KEY = "thub-api-banner-dismissed";
export const API_BANNER_DISMISSED_CLASS = "api-banner-dismissed";

// Runs in <head> before first paint so returning visitors who dismissed the
// banner never see it flash in
export const API_BANNER_PRELOAD_SCRIPT =
  `try{if(localStorage.getItem("${API_BANNER_STORAGE_KEY}"))document.documentElement.classList.add("${API_BANNER_DISMISSED_CLASS}")}catch(e){}`;
