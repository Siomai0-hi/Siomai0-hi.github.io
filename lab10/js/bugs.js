// sort() нь эх массивыг эрэмбэлдэг тул хуулбар дээр ажиллуулна.
export const orderedIds = ids => ids.toSorted((a, b) => a - b);

// Блоктой arrow функцээс утга буцаахгүй бол map нь undefined-ууд өгдөг.
export const photoNames = photos => photos.map(photo => photo.title);

// findIndex-ийн 0 нь эхний зөв индекс, -1 нь олдоогүй гэсэн утга.
export const hasPhoto = (photos, id) => photos.findIndex(photo => photo.id === id) !== -1;
