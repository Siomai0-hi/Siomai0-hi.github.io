import { withDefaults, incrementLikes } from "./objectTools.js";
import { topPhotos } from "./photoTools.js";

export class Album {
  #photos = [];

  constructor(photos = []) {
    for (const photo of photos) this.add(photo);
  }

  get size() { return this.#photos.length; }
  get photos() { return structuredClone(this.#photos); }

  find(id) {
    return structuredClone(this.#photos.find(photo => photo.id === id));
  }

  add(photo) {
    const id = photo.id ?? this.#photos.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    if (!Number.isSafeInteger(id) || this.#photos.some(item => item.id === id)) {
      throw new RangeError("Зургийн ID давхардаагүй бүхэл тоо байх ёстой.");
    }
    const entry = structuredClone(withDefaults({ ...photo, id }));
    this.#photos.push(entry);
    return structuredClone(entry);
  }

  remove(id) {
    const index = this.#photos.findIndex(photo => photo.id === id);
    if (index === -1) return false;
    this.#photos.splice(index, 1);
    return true;
  }

  like(id) {
    const index = this.#photos.findIndex(photo => photo.id === id);
    if (index === -1) return false;
    this.#photos[index] = incrementLikes(this.#photos[index]);
    return true;
  }

  toJSON() { return this.photos; }
  static from(json) {
    const photos = typeof json === "string" ? JSON.parse(json) : json;
    if (!Array.isArray(photos)) throw new TypeError("Зургийн жагсаалт шаардлагатай.");
    return new this(photos);
  }
}

export class FeaturedAlbum extends Album {
  get featured() { return topPhotos(super.photos, 3); }
}
