export const withDefaults = ({ likes = 0, tags = [], ...rest }) => ({ ...rest, likes, tags: [...tags] });
export const renamePhoto = (photo, title) => ({ ...photo, title });
export const addTag = ({ tags, ...rest }, tag) => ({ ...rest, tags: [...new Set([...tags, tag])] });
export const removeTag = ({ tags, ...rest }, tag) => ({ ...rest, tags: tags.filter(t => t !== tag) });
export const incrementLikes = ({ likes, ...rest }) => ({ ...rest, likes: likes + 1 });
export const withoutId = ({ id, ...rest }) => rest;
export const indexById = photos => Object.fromEntries(photos.map(photo => [photo.id, photo]));
export const groupByPlace = photos => {
  if (Object.groupBy) return Object.groupBy(photos, photo => photo.place);
  return photos.reduce((groups, photo) => {
    (groups[photo.place] ??= []).push(photo);
    return groups;
  }, Object.create(null));
};
