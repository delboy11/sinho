// index.html의 스크립트를 가짜 지도 위에서 하루치(86,400초) 돌려보는 테스트
const fs = require('fs');
const assert = require('assert');

function load(file) {
    const html = fs.readFileSync(file, 'utf8');
    const src = [...html.matchAll(/<script type="text\/javascript">([\s\S]*?)<\/script>/g)].pop()[1];
    const stats = { created: 0, tick: null, now: 0 };
    const windows = [];
    const els = {};
    const document = { getElementById: id => (els[id] = els[id] || {}) };
    class InfoWindow {
        constructor(o) { this.content = o.content; stats.created++; windows.push(this); }
        open() {}
        setContent(c) { this.content = c; }
    }
    const kakao = { maps: {
        LatLng: class {}, Marker: class {}, InfoWindow,
        Map: class { setZoomable() {} getLevel() { return 1; } setLevel() {} }
    } };
    const FakeDate = { now: () => (stats.now - 9 * 3600) * 1000 };
    new Function('window', 'document', 'kakao', 'Date', 'setInterval', src)(
        { kakao }, document, kakao, FakeDate, f => { stats.tick = f; });
    return { at(s) { stats.now = s; stats.tick(); return windows.map(w => w.content); }, stats, els };
}

const page = load(__dirname + '/index.html');
const greens = new Array(7).fill(0);
for (let s = 0; s < 86400; s++) {
    const out = page.at(s);
    out.forEach((c, i) => {
        const n = Number(c.match(/(-?\d+)<\/div>$/)[1]);
        assert(n >= 1 && n <= 170, `${s}초 ${i}번째 값이 범위를 벗어남: ${n}`);
        if (s < 170 * 508 && c.includes('바뀌었습니다')) greens[i]++;
    });
    for (const group of [out.slice(0, 4), out.slice(4)]) {
        assert(group.filter(c => c.includes('바뀌었습니다')).length <= 1, `${s}초에 초록불이 겹침`);
    }
}
assert.deepStrictEqual(greens.map(g => g / 508), [23, 27, 27, 27, 25, 25, 19]);
assert.strictEqual(page.stats.created, 7, '인포윈도우는 7개만 만들어야 함');
console.log('통과: 86,400초 전부 정상, 인포윈도우 7개 유지');
