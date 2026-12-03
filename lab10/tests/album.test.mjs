import test from "node:test";
import assert from "node:assert/strict";
import { Album, FeaturedAlbum } from "../js/album.js";
import { searchPhotos, topPhotos } from "../js/photoTools.js";
import { groupByPlace } from "../js/objectTools.js";
import { orderedIds, photoNames, hasPhoto } from "../js/bugs.js";

const sample = { id: 4, title: "Эрэг", place: "Нуур", tags: ["ус"], likes: 1 };

test("хоосон массив", () => assert.deepEqual(topPhotos([]), []));
test("дараалсан хоёр like", () => {
  const album = new Album([sample]);
  album.like(4);
  album.like(4);
  assert.equal(album.find(4).likes, 3);
});
test("зөвхөн зай бүхий хайлт", () => assert.deepEqual(searchPhotos([sample], "   "), [sample]));
test("хуулбарын шошгыг өөрчлөхөд эх зураг хэвээр", () => {
  const album = new Album([sample]);
  album.photos[0].tags.push("уул");
  album.find(4).tags.pop();
  assert.deepEqual(album.find(4).tags, ["ус"]);
});
test("шинэ ID, анхны утгууд, JSON сэргээх", () => {
  const album = Album.from(JSON.stringify(new Album([sample])));
  assert.deepEqual(album.add({ title: "Уул" }), { id: 5, title: "Уул", tags: [], likes: 0 });
  assert.equal(album.remove(5), true);
  assert.equal(album.size, 1);
});
test("онцлох гурав ба газар", () => {
  const album = new FeaturedAlbum([sample, { id: 1, likes: 5 }, { id: 2, likes: 4 }, { id: 3, likes: 3 }]);
  assert.deepEqual(album.featured.map(p => p.id), [1, 2, 3]);
  assert.deepEqual(groupByPlace([sample])["Нуур"], [sample]);
});
test("bugs.js — эрэмбэ, map-ийн буцаалт, индекс 0", () => {
  const ids = [10, 2];
  assert.deepEqual(orderedIds(ids), [2, 10]);
  assert.deepEqual(ids, [10, 2]);
  assert.deepEqual(photoNames([sample]), ["Эрэг"]);
  assert.equal(hasPhoto([sample], 4), true);
  assert.equal(hasPhoto([sample], 3), false);
});
