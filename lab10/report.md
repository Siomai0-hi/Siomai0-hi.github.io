# Лаб 10 · Цомгийн өгөгдөл

`Album.photos`, `find` болон `add` нь гүн хуулбар өгдөг. Тиймээс буцаасан зургийн доторх `tags` массивыг засахад цомогт хадгалсан зураг хэвээр үлдэнэ. Эрэмбэлэхдээ `toSorted()` ашигласан. [MDN — structuredClone](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone) · [MDN — toSorted](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted)

`groupByPlace` нь `Object.groupBy()` ашиглан ижил газартай зургуудыг нэг түлхүүрт цуглуулдаг. Chrome, Edge 117, Firefox 119, Safari болон iOS Safari 17.4 хувилбараас бүрэн дэмждэг. Хуучин хөтөчид уг функц байхгүй бол `reduce` ажиллана. [Can I use — Object.groupBy](https://caniuse.com/mdn-javascript_builtins_object_groupby) · [MDN — Object.groupBy](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/groupBy)

## Гурван алдааны дасгал

Анхны bugs.js хавсаргагдаагүй тул гурван жишээг сэргээн хийв.

| Жишээ | Алдааны шалтгаан | Засвар |
| --- | --- | --- |
| Тоон ID эрэмбэлэх | sort эх массивыг өөрчилдөг | toSorted ба тоон харьцуулагч |
| Зургийн нэрс авах | map-ийн блок дотор return орхивол undefined гарна | Сумтай функцийн илэрхийллээр нэрийг буцаав |
| ID хайх | Индексийг boolean болговол 0 болон −1 буруу тайлбарлагдана | −1-тэй ил харьцуулав |

Тестийг төслийн үндсэн хавтаснаас `node --test lab10/tests/album.test.mjs` командаар ажиллуулна.
