export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const home = (anchor = '') => `${base}/${anchor ? '#' + anchor : ''}`;
export const page = (name: string) => `${base}/${name}/`;
