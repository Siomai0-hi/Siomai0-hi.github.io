export const titles = photos => photos.map(photo => photo.title);
export const places = photos => [...new Set(photos.map(photo => photo.place))];
export const filterByPlace = (photos, place) => photos.filter(photo => !place || photo.place === place);
export const filterByTag = (photos, tag) => photos.filter(photo => photo.tags.includes(tag));
export const searchPhotos = (photos, query) => {
  const term = query.trim().toLowerCase();
  return photos.filter(({ title, place, tags }) =>
    [title, place, ...tags].some(text => text.toLowerCase().includes(term))
  );
};
export const newestFirst = photos => photos.toSorted((a, b) => b.date.localeCompare(a.date));
export const mostLiked = photos => photos.toSorted((a, b) => b.likes - a.likes);
export const topPhotos = (photos, count = 3) => mostLiked(photos).slice(0, Math.max(0, count));
