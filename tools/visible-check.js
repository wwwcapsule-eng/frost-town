// 檢查有沒有東西的 visible 不是 true／false：three.js 只有剛好等於 false 才不畫，寫成 0 會照樣畫出來（v1.59d 第 3～6 關的升級格子就是這樣一開場全冒出來）。
// 用法：載入任何一關後 `visibleCheck()`，回傳空陣列＝沒問題。
window.visibleCheck = () => { let a = __game.player; while (a.parent) a = a.parent; const bad = {}; a.traverse(o => { if (typeof o.visible !== 'boolean') { const k = o.type + ' ' + (o.name || (o.parent && o.parent.name) || '') + ' = ' + JSON.stringify(o.visible); bad[k] = (bad[k] || 0) + 1; } }); return bad; };
