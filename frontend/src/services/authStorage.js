// Le jeton est en localStorage ("Se souvenir de moi") ou en sessionStorage (sinon)
export const getAccessToken = () =>
  localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken');

export const clearAuthStorage = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('user');
  sessionStorage.removeItem('accessToken');
  sessionStorage.removeItem('user');
};
