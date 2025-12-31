sap.ui.define([], function () {
  "use strict";

  async function apiFetch(url, options = {}) {
  



  return fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      "Content-Type": "application/json"
    }
  });
}

  return {
    apiFetch
  };
});
