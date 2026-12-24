// mPower's own service worker (2026-12-23, Salman Kabani): lets it install as
// an app and play with no signal. It looks after this folder only, and only
// ever deletes its own old files, so the tutor and Wanderwhy are left alone.
//
// Made by make_sw.py. Run that again whenever any file here changes: it
// refreshes the list below. If someone forgets, nothing breaks: the code
// always comes from the internet first, and pictures catch up one visit later.
const CACHE = "mpower-app-1";
const FILES = {
"index.html": "9a4aeb48",
"ui.css": "cc29605e",
"ui.js": "608dea7d",
"cloud.js": "03ecc2d3",
"speak.js": "01643cec",
"handson.js": "284c1e0b",
"lessons.js": "ad49a674",
"arcade.js": "c24bca45",
"arcade2.js": "391a21c1",
"teach.js": "40f5079c",
"me.js": "50465668",
"pirate.js": "c8cc138d",
"pirate2.js": "8a01d615",
"pirate3.js": "61123b3c",
"pirate4.js": "c930ca90",
"manifest.webmanifest": "3e4c31f5",
"icon-192.png": "2d524501",
"icon-512.png": "f0318bdf",
"icon-full-512.png": "974bca0b",
"font/flex-Bold.woff2": "c7d18b3a",
"font/flex-Medium.woff2": "fad09361",
"font/flex-Regular.woff2": "b12238c6",
"img/airdock.webp": "016586c3",
"img/airship.webp": "796607d7",
"img/arcade.webp": "c0335a25",
"img/archie.webp": "656639ac",
"img/armchair.webp": "76856d83",
"img/b_cell.webp": "686e388b",
"img/b_circ.webp": "256bcf4c",
"img/b_forge.webp": "5b98d868",
"img/b_mill.webp": "eb1fd0fa",
"img/b_mine.webp": "dac49726",
"img/b_pier.webp": "1d4dcdfb",
"img/b_potion.webp": "5b783570",
"img/b_ranch.webp": "d5fb1954",
"img/b_spark.webp": "24ddff2a",
"img/b_star.webp": "7b280d14",
"img/b_trig.webp": "f93f2f07",
"img/b_well.webp": "25189c8a",
"img/bag.webp": "ca1caf56",
"img/bakery.webp": "18c5739f",
"img/barn.webp": "50fa806e",
"img/batter.webp": "f69a2e82",
"img/beanbag.webp": "2a3646cc",
"img/bed.webp": "0b4e2900",
"img/bedside.webp": "de6a7b23",
"img/bo.webp": "c2578cc5",
"img/board.webp": "4120b31e",
"img/bobber.webp": "3fedda70",
"img/bookshelf.webp": "f2e1dd30",
"img/bowl.webp": "a82f1f3f",
"img/bram.webp": "945145da",
"img/bram_h0.webp": "d5b920ff",
"img/bram_h1.webp": "f764103e",
"img/bram_h2.webp": "d0435cad",
"img/bridge.webp": "134cda41",
"img/bush1.webp": "0306df6c",
"img/bush2.webp": "1da8b469",
"img/bush3.webp": "1fd1c0c2",
"img/cactus.webp": "4c0eb725",
"img/cafe.webp": "75408ba9",
"img/cake.webp": "6a6ae753",
"img/chair.webp": "2bbf8a04",
"img/chalk.webp": "77d552a8",
"img/clock.webp": "56090c1a",
"img/coco.webp": "8efd0b16",
"img/coffee.webp": "5d739953",
"img/coin.webp": "caf3977a",
"img/cone.webp": "a1d32345",
"img/counter.webp": "d0f417d1",
"img/cplant.webp": "9c8c8076",
"img/crates.webp": "a5f3d011",
"img/ctable.webp": "981e67ac",
"img/cup.webp": "f0d33a99",
"img/cupcake.webp": "1c77f00c",
"img/desk.webp": "ca218107",
"img/display.webp": "6ef5d41b",
"img/dock.webp": "ea014918",
"img/door.webp": "39f5763e",
"img/drift.webp": "166c563c",
"img/f_angler.webp": "12aa458e",
"img/f_boot.webp": "2815db5a",
"img/f_chest.webp": "81dd552e",
"img/f_crown.webp": "092c5f3f",
"img/f_ember.webp": "c0419336",
"img/f_gold.webp": "ddd399d0",
"img/f_kite.webp": "b495bb19",
"img/f_koi.webp": "07b355a1",
"img/f_minnow.webp": "233e8048",
"img/f_moss.webp": "485bc3ea",
"img/f_pink.webp": "c4b37aae",
"img/f_puff.webp": "ba2d54e7",
"img/f_royal.webp": "c23d5a4c",
"img/f_stripe.webp": "c811b1c3",
"img/fb_barn.webp": "a671d210",
"img/fb_bunk.webp": "b2d03902",
"img/fb_harness.webp": "eb635e26",
"img/fb_pool.webp": "c03805f8",
"img/fence.webp": "27159780",
"img/fern.webp": "1767f81e",
"img/fizz.webp": "2002481c",
"img/flowerbed.webp": "7f5a5722",
"img/flowers1.webp": "57a9d033",
"img/flowers2.webp": "8d921df9",
"img/fm_candy.webp": "1f09d84d",
"img/fm_carlson.webp": "df2001b6",
"img/fm_crooks.webp": "9bd4e869",
"img/fm_curley.webp": "906c0d28",
"img/fm_cwife.webp": "f3f0fbdf",
"img/fm_george.webp": "b0476452",
"img/fm_lennie.webp": "39738e34",
"img/fm_marchand.webp": "df5abb4d",
"img/fm_poppy.webp": "6e9d9237",
"img/fm_slim.webp": "dd9b0e08",
"img/fm_whit.webp": "3c140e3e",
"img/fp_beans.webp": "0f301350",
"img/fp_bindle.webp": "d40d7938",
"img/fp_books.webp": "9b5e4c68",
"img/fp_bunkbox.webp": "1d2972e5",
"img/fp_cards.webp": "a7ee6b9e",
"img/fp_dog.webp": "13dd9efa",
"img/fp_door.webp": "a0bc3074",
"img/fp_dream.webp": "628329d2",
"img/fp_fire.webp": "d007ca54",
"img/fp_gun.webp": "9db265c2",
"img/fp_hay.webp": "8ae28a13",
"img/fp_heron.webp": "e08be426",
"img/fp_horseshoe.webp": "a479e3d5",
"img/fp_mouse.webp": "f2a0e032",
"img/fp_pup.webp": "d167d380",
"img/fp_shoes.webp": "45abdd94",
"img/fp_shovel.webp": "b933e57a",
"img/fp_snake.webp": "9380723a",
"img/fp_specs.webp": "dc9be089",
"img/fp_wall.webp": "69290953",
"img/fridge.webp": "de014ae0",
"img/gem.webp": "40a16247",
"img/hammer.webp": "c2b079dd",
"img/hatstand.webp": "c41a52c1",
"img/house.webp": "658cbcf9",
"img/i_butter.webp": "2c6aa898",
"img/i_chips.webp": "04d68eb8",
"img/i_choc.webp": "f34d4661",
"img/i_egg.webp": "73c36044",
"img/i_flour.webp": "732d2237",
"img/i_milk.webp": "b277ad94",
"img/i_sugar.webp": "9bf16267",
"img/isl1.webp": "af3f2595",
"img/isl2.webp": "9405727d",
"img/isl3.webp": "aad8b479",
"img/isl4.webp": "668baed9",
"img/isl5.webp": "d083bc79",
"img/ivy.webp": "cb915539",
"img/jarshelf.webp": "e337f96c",
"img/jingle.webp": "2239b632",
"img/juniper.webp": "0f9c8ba9",
"img/k_b1.webp": "2ba6c7b0",
"img/k_banana.webp": "046089ef",
"img/k_bbread.webp": "1ffd6e8b",
"img/k_board.webp": "3f0e2c08",
"img/k_box.webp": "c4519692",
"img/k_carrot.webp": "1421d5f4",
"img/k_ccake.webp": "3e67a1f1",
"img/k_cheese.webp": "30616582",
"img/k_choc.webp": "5d95f9db",
"img/k_coin.webp": "64796edb",
"img/k_cookies.webp": "565cf79d",
"img/k_f1.webp": "1d34a5f8",
"img/k_flap.webp": "8ed198ed",
"img/k_grater.webp": "99565843",
"img/k_hbanana.webp": "869bba60",
"img/k_hbutter.webp": "9d4e877c",
"img/k_hcarrot.webp": "31e305a5",
"img/k_hcheese.webp": "420c9e26",
"img/k_hchoc.webp": "1fe3f64a",
"img/k_knife.webp": "a1945068",
"img/k_lbanana.webp": "d59edeff",
"img/k_lbutter.webp": "d74007a0",
"img/k_lcarrot.webp": "80e89337",
"img/k_lcheese.webp": "29dc6d21",
"img/k_lchoc.webp": "1c510877",
"img/k_masher.webp": "0884dc1b",
"img/k_oats.webp": "381d4d8a",
"img/k_oven.webp": "bcc6afb2",
"img/k_p1.webp": "2a08d0cc",
"img/k_pancakes.webp": "373805b2",
"img/k_plate.webp": "3117973b",
"img/k_s1.webp": "9b7d2952",
"img/k_scale.webp": "e990631e",
"img/k_scones.webp": "6716c5f2",
"img/k_whisk.webp": "4912ed23",
"img/kb_kitchen.webp": "5c5970d6",
"img/kb_market.webp": "29ba3d33",
"img/kb_shop.webp": "aab91183",
"img/kb_work.webp": "627a8708",
"img/kcounter.webp": "d38156a6",
"img/ken.webp": "b448b3c1",
"img/lamp.webp": "5afda558",
"img/laurent.webp": "e55150a8",
"img/log.webp": "c9adc02c",
"img/logs.webp": "4abd34e5",
"img/lookout.webp": "4482bac1",
"img/mabel.webp": "3e6e8966",
"img/macaron.webp": "fd12ff4f",
"img/mapdesk.webp": "65724565",
"img/mirror.webp": "6d658d06",
"img/mo.webp": "4187184b",
"img/oven.webp": "d405f8ad",
"img/p_battery.webp": "66469afc",
"img/p_cart.webp": "366bce2b",
"img/p_scale.webp": "60b1642e",
"img/p_scope.webp": "6b7d2b06",
"img/pg2_body.webp": "43ee5eee",
"img/pg2_legl.webp": "4fe657fd",
"img/pg2_legr.webp": "4151e839",
"img/pg_eye0.webp": "cd4ce37a",
"img/pg_eye1.webp": "b407a03b",
"img/pg_eye2.webp": "7bcc5328",
"img/pg_fal.webp": "2bca1ed4",
"img/pg_far.webp": "0b1984ef",
"img/pg_front.webp": "fb5e104e",
"img/pg_hair.webp": "b73b4393",
"img/pg_head.webp": "2579e3d7",
"img/pg_m0.webp": "fe46d5f2",
"img/pg_m1.webp": "9e79d904",
"img/pg_m2.webp": "98bf0595",
"img/pg_shl.webp": "4226526d",
"img/pg_shr.webp": "582fc681",
"img/pg_sll.webp": "128f40ba",
"img/pg_slr.webp": "cf59ef2b",
"img/pg_tail.webp": "35805390",
"img/pg_thl.webp": "0cd6efa1",
"img/pg_thr.webp": "8e749bc1",
"img/pg_torso.webp": "fce2e691",
"img/pi_anchor.webp": "d630c973",
"img/pi_awning.webp": "f70898bd",
"img/pi_b_mdf.webp": "bd19b2c1",
"img/pi_b_oak.webp": "4223a529",
"img/pi_b_pine.webp": "1f4dd6a2",
"img/pi_ball.webp": "e9d476c1",
"img/pi_barrel.webp": "58b9c0d6",
"img/pi_boat.webp": "dde3e890",
"img/pi_boot.webp": "32d07f59",
"img/pi_bottle.webp": "5b554cf5",
"img/pi_bunks.webp": "9d13afc3",
"img/pi_buoy.webp": "0e30ca24",
"img/pi_cabin.webp": "1b80b477",
"img/pi_cannon.webp": "0fde5a34",
"img/pi_chest.webp": "3f11296c",
"img/pi_chesto.webp": "e4ec1642",
"img/pi_cloth.webp": "da58800c",
"img/pi_compass.webp": "ae10e8da",
"img/pi_count.webp": "ee715935",
"img/pi_crab.webp": "ed0696ba",
"img/pi_crate.webp": "b0b97591",
"img/pi_deck.webp": "7d7e0d89",
"img/pi_drift.webp": "ff515452",
"img/pi_dub.webp": "c58a4ed4",
"img/pi_e_anchor.webp": "3435cab9",
"img/pi_e_skull.webp": "592e60d3",
"img/pi_e_star.webp": "da2c81d0",
"img/pi_e_swords.webp": "b3278175",
"img/pi_e_turtle.webp": "a223fa81",
"img/pi_e_wave.webp": "b4544786",
"img/pi_fix1.webp": "24113529",
"img/pi_fix2.webp": "96377b63",
"img/pi_fix3.webp": "9ea85e5b",
"img/pi_fix4.webp": "e0dc6514",
"img/pi_fuse.webp": "be3a1dc9",
"img/pi_galley.webp": "444f7346",
"img/pi_gkey.webp": "d02a4d47",
"img/pi_glass.webp": "fd27690f",
"img/pi_grass.webp": "ffaeb0eb",
"img/pi_gull.webp": "fa33d766",
"img/pi_gunner.webp": "95a12617",
"img/pi_hammer.webp": "0db65900",
"img/pi_helm.webp": "670b46a4",
"img/pi_hold.webp": "6998bd04",
"img/pi_hole.webp": "2df5950c",
"img/pi_horizon.webp": "1f4cb10d",
"img/pi_hut.webp": "26801f82",
"img/pi_keeper.webp": "77d1888b",
"img/pi_keg.webp": "2a06fa7c",
"img/pi_lagoon.webp": "ed81f3f3",
"img/pi_lantern.webp": "31de1f80",
"img/pi_ledger.webp": "960f223e",
"img/pi_light.webp": "ee0cb421",
"img/pi_lock.webp": "763c88fd",
"img/pi_lockx.webp": "cbc51dbb",
"img/pi_mdf.webp": "5997361f",
"img/pi_monkey.webp": "05880150",
"img/pi_moon.webp": "d295def0",
"img/pi_oak.webp": "d3f7ee7b",
"img/pi_odd.webp": "82de8093",
"img/pi_palm.webp": "ed136f1c",
"img/pi_palm2.webp": "7b9012dd",
"img/pi_parch.webp": "67058977",
"img/pi_parrot.webp": "fdc718bd",
"img/pi_patch.webp": "3e506f79",
"img/pi_pearl.webp": "56ca8952",
"img/pi_peg.webp": "a0cd5a27",
"img/pi_percy.webp": "8a02b874",
"img/pi_pet.webp": "984cce31",
"img/pi_piece.webp": "fadee0d6",
"img/pi_pine.webp": "a00f25d1",
"img/pi_plank.webp": "b5d59c3e",
"img/pi_pole.webp": "310f3881",
"img/pi_post.webp": "37f5967d",
"img/pi_purser.webp": "4641a913",
"img/pi_redx.webp": "3909d55e",
"img/pi_reef.webp": "fc9cf2f2",
"img/pi_ring.webp": "2bfc973e",
"img/pi_rocks.webp": "8360fd69",
"img/pi_rope.webp": "c662fea2",
"img/pi_ropeh.webp": "497fffe1",
"img/pi_ruby.webp": "183128f9",
"img/pi_sack.webp": "a97e08c8",
"img/pi_saw.webp": "832673bc",
"img/pi_scales.webp": "fb877e2c",
"img/pi_scroll.webp": "8a3420e1",
"img/pi_seaside.webp": "da14d389",
"img/pi_seatop.webp": "5f563bd2",
"img/pi_ship.webp": "029f6969",
"img/pi_sign.webp": "77558349",
"img/pi_smoke.webp": "30be3772",
"img/pi_snap.webp": "d2f51579",
"img/pi_spade.webp": "c325bb43",
"img/pi_splash.webp": "36529b0a",
"img/pi_stall.webp": "7521b7d1",
"img/pi_surd.webp": "366b285d",
"img/pi_target.webp": "11814be1",
"img/pi_tower.webp": "ffc52cbf",
"img/pi_trihat.webp": "8f2132df",
"img/pi_turtle.webp": "90bf77bf",
"img/pi_whale.webp": "26ea77bb",
"img/pi_wheel.webp": "05479bb2",
"img/pi_wheelx.webp": "af41afca",
"img/pi_wreck.webp": "f63c5e34",
"img/pier.webp": "8cc01d7f",
"img/pierre.webp": "ac22c002",
"img/pierre_h0.webp": "e9632868",
"img/pierre_h1.webp": "829e0e18",
"img/pierre_h2.webp": "da088d9c",
"img/pip.webp": "57cb874a",
"img/plane.webp": "b0c11f3b",
"img/planks.webp": "f7d15f29",
"img/plant.webp": "f6f4565f",
"img/plotsite.webp": "1f055340",
"img/r_brownies.webp": "56a9f070",
"img/r_burnt.webp": "940afa41",
"img/r_cookie.webp": "e10222de",
"img/r_mess.webp": "681e90b0",
"img/r_pancakes.webp": "4ad37c63",
"img/r_splat.webp": "19947204",
"img/rack.webp": "d8eec12f",
"img/rocks.webp": "e1bba482",
"img/rod.webp": "eb516bea",
"img/rosa.webp": "0b748467",
"img/rug.webp": "d617b24f",
"img/rug2.webp": "54205763",
"img/shop.webp": "0ffecc70",
"img/shopcounter.webp": "c6dfe524",
"img/shrooms.webp": "633d0af6",
"img/sign.webp": "f30ebb52",
"img/sink.webp": "d5c62061",
"img/stand.webp": "b4d5982a",
"img/stool.webp": "a1128dc7",
"img/stump.webp": "0962e3a4",
"img/tablesaw.webp": "0473b3e8",
"img/till.webp": "0a9187c0",
"img/toolbench.webp": "3d03bea0",
"img/toolbox.webp": "475b273f",
"img/tree1.webp": "756b3e4e",
"img/tree2.webp": "3af54717",
"img/tree3.webp": "07beb81d",
"img/tree4.webp": "c0eff576",
"img/tree5.webp": "9942fd1e",
"img/tree6.webp": "9bfd1b3e",
"img/trophy.webp": "b920b7cf",
"img/tv.webp": "ee9100dd",
"img/wallshelf.webp": "5909d828",
"img/wardrobe.webp": "c788fc92",
"img/wd_blueprint.webp": "cedd2daa",
"img/wd_boat.webp": "970456a2",
"img/wd_clock.webp": "25f0bbd8",
"img/wd_cork.webp": "0b488707",
"img/wd_cups.webp": "bfca994d",
"img/wd_eiffel.webp": "badfc9fc",
"img/wd_hats.webp": "d5e0d4c0",
"img/wd_island.webp": "79433c63",
"img/wd_paint.webp": "3d2fcbc4",
"img/wd_pans.webp": "28ea64b5",
"img/wd_plants.webp": "1325fa85",
"img/wd_tools.webp": "64745369",
"img/whisk.webp": "d8fd45d9",
"img/wil.webp": "4193e7a4",
"img/window.webp": "b9b64e66",
"img/workbench.webp": "2e273a81",
"version.js": "34d34484"
};
const SDK = ["app", "auth", "firestore"].map((n) => `https://www.gstatic.com/firebasejs/10.12.2/firebase-${n}.js`);
const HOME = new URL("./", self.location).href;
const MARK = HOME + "__files";                       // which version of each file is kept

const keyOf = (u) => { const x = new URL(u, HOME); x.search = ""; x.hash = ""; return x.href === HOME ? HOME + "index.html" : x.href; };

// Download whatever is missing or changed since last time.
let filling = null;
function fill() {
  return filling || (filling = (async () => {
    const c = await caches.open(CACHE);
    const old = await c.match(MARK).then((r) => (r ? r.json() : {})).catch(() => ({}));
    const have = { ...old }, todo = [];
    for (const [f, h] of Object.entries(FILES)) if (old[f] !== h || !(await c.match(keyOf(f)))) todo.push([f, h]);
    for (const u of SDK) if (!(await c.match(u))) todo.push([u, 0]);
    if (!(await c.match(keyOf("../firebase-config.js")))) todo.push(["../firebase-config.js", 0]);
    let left = 0;
    const work = async () => {
      for (let t; (t = todo.shift());) {
        try {
          const r = await fetch(new URL(t[0], HOME).href, { cache: "no-cache" });
          if (!r.ok) throw 0;
          await c.put(keyOf(t[0]), r);
          if (t[1]) have[t[0]] = t[1];
        } catch (e) { if (t[1]) left++; }
      }
    };
    await Promise.all([1, 2, 3, 4, 5, 6].map(work));
    for (const f of Object.keys(have)) if (!(f in FILES)) { delete have[f]; await c.delete(keyOf(f)); }
    await c.put(MARK, new Response(JSON.stringify(have)));
    return left;
  })().finally(() => { filling = null; }));
}

self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(fill()); });
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("mpower-app-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("message", (e) => {
  if (e.data === "ran") e.source.postMessage({ mpower: "ran", kept: ran.get(e.source.id) || {} });
  if (e.data === "fill") e.waitUntil(fill().then((left) => e.source && e.source.postMessage({ mpower: "files", left })));
});

// Which kept copies each open page was given, so the page can tell if any of it is old.
const ran = new Map();
const print = async (r) => [...new Uint8Array(await crypto.subtle.digest("SHA-1", await r.arrayBuffer()))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 10);

// The newest copy if the internet answers in time, the kept one if not.
// Without this the browser holds on to code for ten minutes by itself and never asks us.
const fresh = (r) => { if (!r.ok || r.redirected || r.type === "opaque") return r; const head = new Headers(r.headers); head.set("cache-control", "no-cache"); return new Response(r.body, { status: r.status, headers: head }); };
async function newest(req, key, wait, page) {
  const c = await caches.open(CACHE), kept = await c.match(key);
  const net = fetch(req.mode === "navigate" ? req.url : req, { cache: "no-cache" }).then(async (r) => {
    if (r.ok) await c.put(key, r.clone());
    return r;
  });
  if (!kept) return net.then(fresh);
  net.catch(() => {});
  const slow = new Promise((ok) => setTimeout(() => ok(kept), wait));
  const got = await Promise.race([net.then((r) => (r.ok ? r : kept)).catch(() => kept), slow]);
  if (got !== kept) return fresh(got);
  if (page && key.startsWith(HOME)) {
    if (!ran.has(page)) ran.set(page, {});
    ran.get(page)[key.slice(HOME.length)] = await print(kept.clone());
  }
  return fresh(kept);
}
// Pictures and fonts: the kept copy straight away, refreshed quietly behind it.
async function quick(req, key, event) {
  const c = await caches.open(CACHE), kept = await c.match(key);
  const net = fetch(req, { cache: "no-cache" }).then(async (r) => { if (r.ok) await c.put(key, r.clone()); return r; });
  if (!kept) return net;
  event.waitUntil(net.catch(() => {}));
  // without this the page holds on to a picture for ten minutes and never asks again
  const head = new Headers(kept.headers); head.set("cache-control", "no-cache");
  return new Response(kept.body, { status: 200, headers: head });
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url), key = keyOf(req.url);
  if (SDK.includes(key)) { e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(key)) || fetch(req))); return; }
  if (key === keyOf("../firebase-config.js")) { e.respondWith(newest(req, key, 4000)); return; }
  if (url.origin !== self.location.origin || !key.startsWith(HOME)) return;   // cloud save and sign in go straight out
  if (url.pathname.endsWith("/version.json")) return;                          // "am I on the latest?" must really ask the site
  if (/\.(webp|png|woff2)$/.test(url.pathname)) e.respondWith(quick(req, key, e));
  else e.respondWith(newest(req, key, 4000, req.mode === "navigate" ? e.resultingClientId : e.clientId));
});
