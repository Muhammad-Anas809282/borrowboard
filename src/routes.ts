// SHARED BASE FILE — route constants.
export const ROUTES = {
  browse: '/',
  myStuff: '/my-stuff',
  dashboard: '/dashboard',
  item: '/items/:itemId',
  user: '/users/:userId',
} as const;

export const itemPath = (id: string) => `/items/${encodeURIComponent(id)}`;
export const userPath = (id: string) => `/users/${encodeURIComponent(id)}`;
