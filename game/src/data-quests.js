// data-quests.js — people and trouble: 28 named villagers with dialogue,
// 18 foe kinds, 5 bosses, 12 story quests, 24 side quests, 24 recipes and
// 16 upgrades. Every count in the title is counted from these tables.
'use strict';
const OWQ = window.OW;

// [name, role, town, shirt, line] — talk with E; some hand out side quests.
const NPC_ROWS = [
  ['Nenek Sari', 'Penjaga Lentera', 'pasar', '#b23a48', 'Setiap lentera yang kaunyalakan, fajar selangkah lebih dekat, Nak.'],
  ['Pak Haji Darma', 'Kepala Pasar', 'pasar', '#38618c', 'Pasar apung tidak pernah tidur. Perahu datang, kabar ikut datang.'],
  ['Mbak Rini', 'Penjual Rempah', 'pasar', '#e07a3f', 'Rempahku dari tiga pulau. Coba cium, ini pala dari timur.'],
  ['Bang Udin', 'Nelayan', 'pasar', '#2a9d8f', 'Ikan di sungai besar-besar sejak lentera dermaga menyala lagi.'],
  ['Dewi Lestari', 'Pembuat Lampion', 'pasar', '#d9a441', 'Lampionku pakai bambu hutan berbisik. Ringan, tidak mudah padam.'],
  ['Ki Broto', 'Dalang Wayang', 'pasar', '#7b4b94', 'Bayangan di Pulau Kabut bergerak sendiri. Aku tidak menggerakkannya.'],
  ['Pak Tani Wardi', 'Petani Sawah', 'desa', '#67ad3e', 'Seribu tangga sawah, seribu cermin kecil untuk matahari.'],
  ['Ibu Lastri', 'Penumbuk Padi', 'desa', '#c4743f', 'Padi emas tahun ini berat. Kerbau saja sampai tersenyum.'],
  ['Joko Prasetyo', 'Penggembala Kerbau', 'desa', '#8a5a2b', 'Kerbauku Si Banteng bisa lari kalau ada madu. Mau coba tunggang?'],
  ['Sinta Ayu', 'Guru Desa', 'desa', '#38618c', 'Anak-anak menggambar peta pulau dari cerita nenek mereka.'],
  ['Mbah Wiryo', 'Sesepuh Desa', 'desa', '#6b4a4a', 'Dulu fajar sampai ke gunung. Lalu lentera padam satu-satu.'],
  ['Ratna Sari', 'Penjaga Benteng', 'benteng', '#b23a48', 'Benteng batu ini dibangun dari batu yang diangkat bersama-sama.'],
  ['Kapten Bima', 'Komandan Jaga', 'benteng', '#22384f', 'Perampok garam makin berani. Jalan ke timur butuh penjaga.'],
  ['Pustakawan Nara', 'Penjaga Lontar', 'benteng', '#7b4b94', 'Daun lontar tertua bercerita tentang lentera keempat puluh delapan.'],
  ['Tukang Besi Guntur', 'Pandai Besi', 'benteng', '#573b3b', 'Besi dari gurun garam, bara dari gunung. Pedangmu bisa jadi legenda.'],
  ['Dokter Maya', 'Tabib Kota', 'benteng', '#2a9d8f', 'Melati dan madu hutan. Itu resepku untuk hampir semua luka.'],
  ['Walikota Arga', 'Walikota Benteng', 'benteng', '#d9a441', 'Kota ini aman selama lentera gerbang tetap menyala.'],
  ['Kapten Sari Laut', 'Kapten Perahu', 'pelabuhan', '#19a7c9', 'Kapalku karam di karang putih. Kerangnya masih bernyanyi di sana.'],
  ['Nelayan Paiman', 'Nelayan Karang', 'pelabuhan', '#e8d29a', 'Karang bercahaya kalau malam. Jangan injak, ikuti cahayanya.'],
  ['Mbak Tuti', 'Penjual Ikan', 'pelabuhan', '#e07a3f', 'Ikan segar! Ditangkap sebelum fajar, dijual sebelum panas!'],
  ['Pak Selam', 'Penyelam Mutiara', 'pelabuhan', '#38618c', 'Mutiara di kerang besar. Kepiting raksasa menjaganya, hati-hati.'],
  ['Rara Mendut', 'Penyanyi Pelabuhan', 'pelabuhan', '#b23a48', 'Laguku tentang lentera yang menyeberangi laut. Mau dengar?'],
  ['Kakek Ombak', 'Penjaga Mercusuar', 'pelabuhan', '#6b4a4a', 'Mercusuar ini lentera terbesar kami. Jaga apinya, Nak.'],
  ['Petapa Kabut', 'Petapa', 'pasar', '#4a6b8a', 'Di pulau kabut, bayanganmu berjalan di depanmu. Ikuti saja.'],
  ['Pemburu Laras', 'Pemburu Hutan', 'desa', '#14532d', 'Harimau bambu tidak menyerang orang yang membawa cahaya.'],
  ['Pedagang Kelana', 'Pedagang', 'benteng', '#c4743f', 'Aku jual peta, beli cerita. Ceritamu laku mahal di timur.'],
  ['Anak Layangan Bimo', 'Anak Desa', 'desa', '#d9a441', 'Layanganku terbang sampai bukit! Aku bisa lihat gunung dari sana!'],
  ['Penambang Bara', 'Penambang', 'pelabuhan', '#e25822', 'Bara lentera dari kawah tidak pernah dingin. Ajaib, kan?'],
];
OWQ.NPCS = NPC_ROWS.map(([name, role, town, shirt, line], i) => ({
  id: i, name, role, town, shirt, line, x: 0, y: 0, homeX: 0, homeY: 0, phase: i * 1.7,
}));

// 18 foe kinds. behavior: chase | charge | spit | fly | tank | split | ambush
const ENEMY_ROWS = [
  ['crab', 'Kepiting Karang Raksasa', 46, 9, 62, 'ambush', '#e25822'],
  ['thief', 'Pencuri Pasar', 38, 8, 118, 'chase', '#7b4b94'],
  ['spirit', 'Arwah Lentera Padam', 34, 11, 84, 'fly', '#9fd8e8'],
  ['boar', 'Babi Hutan Sawah', 58, 12, 96, 'charge', '#8a5a2b'],
  ['heron', 'Bangau Pemarah', 30, 8, 132, 'fly', '#e8e3d5'],
  ['tiger', 'Harimau Bambu', 72, 16, 124, 'charge', '#e07a3f'],
  ['monkey', 'Monyet Pencuri Buah', 28, 6, 148, 'chase', '#a9713f'],
  ['wisp', 'Api Kabut', 26, 13, 92, 'spit', '#7fd4c1'],
  ['croc', 'Buaya Danau Cermin', 88, 18, 70, 'ambush', '#386641'],
  ['leech', 'Lintah Rawa Hitam', 24, 7, 76, 'split', '#3c5a75'],
  ['pirate', 'Bajak Laut Karang', 64, 14, 104, 'chase', '#22384f'],
  ['jelly', 'Ubur-Ubur Bercahaya', 32, 12, 58, 'spit', '#e88ac0'],
  ['scorpion', 'Kalajengking Garam', 52, 15, 88, 'ambush', '#b23a48'],
  ['raider', 'Perampok Garam', 68, 15, 110, 'charge', '#c4743f'],
  ['vulture', 'Burung Bangkai Gurun', 36, 10, 140, 'fly', '#6b4a4a'],
  ['golem', 'Golem Batu Benteng', 130, 20, 52, 'tank', '#8d99ae'],
  ['imp', 'Setan Bara Kecil', 42, 14, 116, 'spit', '#e25822'],
  ['shadow', 'Bayangan Wayang', 56, 17, 126, 'split', '#1c2438'],
];
OWQ.ENEMIES = {};
for (const [id, name, hp, dmg, speed, behavior, color] of ENEMY_ROWS) {
  OWQ.ENEMIES[id] = { id, name, hp, dmg, speed, behavior, color };
}
OWQ.ENEMY_COUNT = ENEMY_ROWS.length;

// Five bosses, each with three phases and a named arena on the map.
OWQ.BOSSES = [
  { id: 'kepiting', name: 'RAJA KEPITING KARANG', title: 'King of the White Coral', x: 3560, y: 2980, hp: 520, dmg: 20, color: '#e25822', minLit: 0, reward: 220 },
  { id: 'harimau', name: 'HARIMAU BAMBU PUTIH', title: 'White Tiger of the Whispering Forest', x: 620, y: 880, hp: 760, dmg: 24, color: '#f2ead8', minLit: 6, reward: 340 },
  { id: 'buaya', name: 'BUAYA DANAU CERMIN', title: 'The Mirror Lake Leviathan', x: 2200, y: 980, hp: 980, dmg: 27, color: '#2f7d32', minLit: 14, reward: 480 },
  { id: 'wayang', name: 'DALANG BAYANGAN', title: 'The Shadow Puppeteer', x: 1450, y: 420, hp: 1240, dmg: 30, color: '#1c2438', minLit: 24, reward: 650 },
  { id: 'senja', name: 'PENJAGA SENJA ABADI', title: 'Keeper of the Endless Dusk', x: 3950, y: 620, hp: 1680, dmg: 34, color: '#ff7847', minLit: 36, reward: 1000 },
];

// Quest objectives: talk(npc) gather(item,n) kill(region,n) light(total)
// visit(landmark) boss(index). Rewards: gold + xp (+ item sometimes).
OWQ.STORY_QUESTS = [
  { title: 'Lentera Pertama', text: 'Bicara dengan Nenek Sari di Pasar Apung', type: 'talk', npc: 0, gold: 40, xp: 30 },
  { title: 'Bara untuk Dermaga', text: 'Kumpulkan 3 Bara Lentera', type: 'gather', item: 'bara', n: 3, gold: 60, xp: 45 },
  { title: 'Fajar Selangkah', text: 'Nyalakan lentera shrine sampai 3 menyala', type: 'light', n: 3, gold: 90, xp: 70 },
  { title: 'Jalan ke Sawah', text: 'Kunjungi Lumbung Padi Emas', type: 'visit', landmark: 5, gold: 80, xp: 60 },
  { title: 'Babi di Tangga Sawah', text: 'Kalahkan 5 musuh di Sawah Seribu Tangga', type: 'kill', region: 'sawah', n: 5, gold: 120, xp: 90 },
  { title: 'Peta Daun Lontar', text: 'Bicara dengan Pustakawan Nara di Kota Benteng', type: 'talk', npc: 13, gold: 110, xp: 85 },
  { title: 'Sepuluh Lentera', text: 'Nyalakan lentera shrine sampai 10 menyala', type: 'light', n: 10, gold: 180, xp: 140 },
  { title: 'Raja Karang Putih', text: 'Kalahkan RAJA KEPITING KARANG', type: 'boss', boss: 0, gold: 260, xp: 200 },
  { title: 'Harimau Putih', text: 'Kalahkan HARIMAU BAMBU PUTIH (perlu 6 lentera)', type: 'boss', boss: 1, gold: 340, xp: 260 },
  { title: 'Dua Puluh Empat Fajar', text: 'Nyalakan lentera shrine sampai 24 menyala', type: 'light', n: 24, gold: 420, xp: 320 },
  { title: 'Dalang Bayangan', text: 'Kalahkan DALANG BAYANGAN di Pulau Kabut (perlu 24 lentera)', type: 'boss', boss: 3, gold: 650, xp: 480 },
  { title: 'Senja Terakhir', text: 'Kalahkan PENJAGA SENJA ABADI (perlu 36 lentera)', type: 'boss', boss: 4, gold: 1200, xp: 900 },
];

// 24 side quests handed out by named villagers (giver = NPC index).
const SIDE_ROWS = [
  [3, 'Ikan untuk Pasar', 'gather', 'ikan', 4, 70], [4, 'Bambu untuk Lampion', 'gather', 'bambu', 5, 80],
  [2, 'Rempah dari Timur', 'gather', 'rempah', 3, 90], [7, 'Padi untuk Lumbung', 'gather', 'padi', 6, 85],
  [8, 'Madu untuk Si Banteng', 'gather', 'madu', 2, 75], [15, 'Melati untuk Obat', 'gather', 'bunga', 4, 95],
  [14, 'Besi untuk Pedang', 'gather', 'besi', 4, 130], [20, 'Kerang Mutiara', 'gather', 'kerang', 3, 140],
  [27, 'Belerang Kawah', 'gather', 'belerang', 3, 160], [18, 'Garam Merah Muda', 'gather', 'garam', 4, 110],
  [12, 'Jalan Timur Aman', 'kill', 'garam', 6, 170], [11, 'Pencuri di Gerbang', 'kill', 'benteng', 5, 140],
  [24, 'Harimau Mengintai', 'kill', 'bambu', 6, 180], [17, 'Bajak Laut Karang', 'kill', 'karang', 6, 190],
  [22, 'Cahaya Mercusuar', 'light', '', 8, 200], [0, 'Lentera Nenek', 'light', '', 16, 320],
  [13, 'Lontar yang Hilang', 'visit', 27, 0, 120], [21, 'Lagu di Mercusuar', 'visit', 16, 0, 130],
  [26, 'Layang-Layang Bimo', 'visit', 36, 0, 90], [5, 'Panggung Wayang', 'visit', 32, 0, 210],
  [16, 'Alun-Alun Wayang', 'visit', 26, 0, 100], [9, 'Peta Anak Desa', 'visit', 13, 0, 110],
  [19, 'Ikan Subuh', 'gather', 'ikan', 6, 120], [25, 'Cerita dari Timur', 'kill', 'gunung', 6, 260],
];
OWQ.SIDE_QUESTS = SIDE_ROWS.map(([giver, title, type, target, n, gold], i) => ({
  id: i, giver, title, type,
  item: type === 'gather' ? target : null,
  region: type === 'kill' ? target : null,
  landmark: type === 'visit' ? target : null,
  n, gold, xp: Math.round(gold * 0.75),
  text: type === 'gather' ? `Kumpulkan ${n} ${target}` :
    type === 'kill' ? `Kalahkan ${n} musuh di ${target}` :
    type === 'light' ? `Nyalakan lentera sampai ${n} menyala` : 'Kunjungi tempat yang ditandai',
}));

// 24 crafting recipes. Effects are real: stats, consumables, traversal gear.
OWQ.RECIPES = [
  { id: 'jamu', name: 'Jamu Pulih', icon: '✚', cost: { bunga: 1, madu: 1 }, kind: 'consumable', desc: '+60 HP saat dipakai (1)' },
  { id: 'sate', name: 'Sate Ikan Bakar', icon: '🍢', cost: { ikan: 2, rempah: 1 }, kind: 'consumable', desc: '+40 HP, +stamina (2)' },
  { id: 'kopi', name: 'Kopi Tubruk', icon: '☕', cost: { rempah: 1, madu: 1 }, kind: 'consumable', desc: 'Stamina penuh + lari cepat 20 dtk (3)' },
  { id: 'anakpanah', name: 'Anak Panah Bambu x8', icon: '🏹', cost: { bambu: 2 }, kind: 'arrows', desc: '+8 anak panah' },
  { id: 'minyak', name: 'Minyak Lentera', icon: '☀', cost: { bara: 1, bunga: 1 }, kind: 'consumable', desc: 'Ledakan Fajar terisi penuh (4)' },
  { id: 'perisai', name: 'Perisai Rotan', icon: '⬟', cost: { bambu: 4, kayu: 2 }, kind: 'armor', tier: 1, desc: 'Armor +2' },
  { id: 'zirah', name: 'Zirah Besi Garam', icon: '◆', cost: { besi: 5, garam: 2 }, kind: 'armor', tier: 2, desc: 'Armor +5' },
  { id: 'zirah2', name: 'Zirah Obsidian', icon: '▲', cost: { besi: 6, belerang: 3 }, kind: 'armor', tier: 3, desc: 'Armor +9' },
  { id: 'pedang1', name: 'Keris Bambu Tajam', icon: '†', cost: { bambu: 3, besi: 1 }, kind: 'weapon', tier: 1, desc: 'Serangan +4' },
  { id: 'pedang2', name: 'Pedang Besi Benteng', icon: '⚔', cost: { besi: 5, kayu: 2 }, kind: 'weapon', tier: 2, desc: 'Serangan +9' },
  { id: 'pedang3', name: 'Keris Bara Senja', icon: '🔥', cost: { besi: 6, bara: 3, belerang: 2 }, kind: 'weapon', tier: 3, desc: 'Serangan +16 + bakar' },
  { id: 'busur1', name: 'Busur Bambu', icon: '🏹', cost: { bambu: 4, bunga: 1 }, kind: 'bow', tier: 1, desc: 'Panah +6 dmg' },
  { id: 'busur2', name: 'Busur Kayu Jati', icon: '◎', cost: { kayu: 5, besi: 2 }, kind: 'bow', tier: 2, desc: 'Panah +13 dmg' },
  { id: 'layar', name: 'Layar Perahu Cepat', icon: '⛵', cost: { bambu: 4, kayu: 3 }, kind: 'gear', desc: 'Perahu +45% cepat' },
  { id: 'pelana', name: 'Pelana Kerbau', icon: '🐃', cost: { kayu: 3, padi: 3 }, kind: 'gear', desc: 'Tunggang kerbau (G) +60%' },
  { id: 'layang', name: 'Sayap Layang Bambu', icon: '🪁', cost: { bambu: 6, bunga: 2 }, kind: 'gear', desc: 'Glider: tahan Space di lereng' },
  { id: 'sepatu', name: 'Sepatu Anyaman', icon: '»', cost: { bambu: 2, bunga: 2 }, kind: 'gear', desc: 'Lari +12%' },
  { id: 'tas', name: 'Tas Anyaman Besar', icon: '▣', cost: { bambu: 3, padi: 2 }, kind: 'gear', desc: 'Panen +1 tiap node' },
  { id: 'kalung', name: 'Kalung Kerang Mutiara', icon: '○', cost: { kerang: 3, bunga: 1 }, kind: 'gear', desc: 'XP +15%' },
  { id: 'cincin', name: 'Cincin Garam Merah', icon: '◎', cost: { garam: 3, besi: 1 }, kind: 'gear', desc: 'Emas musuh +25%' },
  { id: 'topi', name: 'Caping Hujan', icon: '△', cost: { bambu: 2, padi: 2 }, kind: 'gear', desc: 'Badai tidak memperlambat' },
  { id: 'lentera', name: 'Lentera Genggam', icon: '🏮', cost: { bambu: 2, bara: 1 }, kind: 'gear', desc: 'Cahaya pribadi lebih luas' },
  { id: 'gendang', name: 'Genderang Kecil', icon: '●', cost: { kayu: 3, rempah: 1 }, kind: 'gear', desc: 'Ledakan Fajar +40% dmg' },
  { id: 'peta', name: 'Peta Daun Lontar', icon: '✦', cost: { kayu: 1, bunga: 2 }, kind: 'gear', desc: 'Semua landmark terlihat di peta' },
];

// 16 upgrades: four tracks of four, bought with level-up points (U).
OWQ.UPGRADES = [
  ['Raga', 'Kulit Kayu Jati', '+20 HP maks'], ['Raga', 'Napas Panjang', '+30 stamina'],
  ['Raga', 'Langkah Ringan', '+8% kecepatan'], ['Raga', 'Hati Beringin', 'Regenerasi HP'],
  ['Keris', 'Tebasan Lebar', 'Busur serangan +30%'], ['Keris', 'Tangan Cepat', 'Serang 20% lebih cepat'],
  ['Keris', 'Mata Elang', 'Panah menembus musuh'], ['Keris', 'Bara di Ujung Keris', 'Serangan membakar'],
  ['Fajar', 'Api Kecil', 'Ledakan Fajar +25%'], ['Fajar', 'Lentera Menyala Sendiri', 'Shrine gratis bara'],
  ['Fajar', 'Fajar di Punggung', 'Musuh di cahaya -35% dmg'], ['Fajar', 'Matahari Terbit', 'Ledakan Fajar menyembuhkan'],
  ['Jalan', 'Kaki Pelaut', 'Perahu +25%'], ['Jalan', 'Sahabat Kerbau', 'Kerbau +25%, tidak lelah'],
  ['Jalan', 'Angin Layang', 'Glider lebih lama'], ['Jalan', 'Penemu Jalan', 'Landmark memberi 2x XP'],
].map(([track, name, desc], i) => ({ id: i, track, name, desc }));

OWQ.COUNTS = {
  regions: OWQ.REGIONS.length, landmarks: OWQ.LANDMARKS.length,
  npcs: OWQ.NPCS.length, enemies: OWQ.ENEMY_COUNT, bosses: OWQ.BOSSES.length,
  storyQuests: OWQ.STORY_QUESTS.length, sideQuests: OWQ.SIDE_QUESTS.length,
  recipes: OWQ.RECIPES.length, upgrades: OWQ.UPGRADES.length,
  resources: OWQ.RESOURCES.length, weathers: OWQ.WEATHERS.length, towns: OWQ.TOWNS.length,
};
