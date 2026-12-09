/* Rebuild the crawlable homepage and the matching client template together. */
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const cards=[
 ['workplace','WORKPLACE','Workplace & Endgeräte','Workplace & devices','Notebooks, Workstations und Displays für produktive Arbeit.','Notebooks, workstations and displays for productive work.','workstation','Notebooks Laptop Desktop Workstation Display Monitor Endgeräte','workplace'],
 ['infrastructure','DATA CENTER','Server & Storage','Servers & storage','Rechenleistung, Datenspeicher und Backup für Ihre Infrastruktur.','Compute, data storage and backup for your infrastructure.','server-rack','Server Storage Backup Rechenzentrum Infrastructure HPE Dell','infra'],
 ['infrastructure','NETWORK','Netzwerk & WLAN','Networking & Wi-Fi','Switching, Routing und drahtlose Verbindungen für vernetzte Standorte.','Switching, routing and wireless connectivity for connected sites.','switch','Netzwerk WLAN Wi-Fi Switch Router Cisco Aruba Grandstream','network'],
 ['security','SECURITY','Cybersecurity','Cybersecurity','Firewalls, Endpoint-Schutz und sichere Zugänge für Unternehmen.','Firewalls, endpoint protection and secure access for businesses.','firewall','Security Firewall Fortinet Sophos Endpoint Identity Schutz','security'],
 ['infrastructure','CLOUD & SOFTWARE','Cloud & Lizenzen','Cloud & licensing','Software, Subscriptions und Lizenzierung passend zu Ihrer Umgebung.','Software, subscriptions and licensing suited to your environment.','global-network','Cloud Microsoft Azure 365 Software Lizenz License SaaS','cloud'],
 ['collaboration','COLLABORATION','Kommunikation & Meetings','Communication & meetings','Headsets, Konferenztechnik und IP-Telefonie für gute Zusammenarbeit.','Headsets, conferencing equipment and IP telephony for better collaboration.','meeting-room','Jabra Logitech Headset Video Meeting Telefon Grandstream Collaboration','collab']
];
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bi=(de,en,tag='span')=>`<${tag} data-de="${escape(de)}" data-en="${escape(en)}">${escape(de)}</${tag}>`;
let home=fs.readFileSync(path.join(root,'assets/home-redesign.html'),'utf8');
// Serve the licensed real photograph locally. All variants are smaller than its original.
home=home.replace(/<picture>[\s\S]*?<\/picture>/,'<picture><source media="(max-width:720px)" srcset="assets/hero/server-racks-960.webp 960w, assets/hero/server-racks-1920.webp 1920w" sizes="100vw"><img class="en-hero-photo" src="assets/hero/server-racks-1920.webp" srcset="assets/hero/server-racks-960.webp 960w, assets/hero/server-racks-1920.webp 1920w, assets/hero/server-racks-3840.webp 3840w" sizes="(max-width: 720px) 100vw, 55vw" width="3840" height="2160" alt="" decoding="async" fetchpriority="high"></picture>');
const grid=cards.map(([group,,de,en,description,english,image,search])=>`<article class="en-product" data-group="${group}" data-search="${search}"><div class="en-product-visual"><img src="assets/images/${image}.webp" alt="" width="1100" height="733" loading="lazy" decoding="async"></div><div class="en-product-copy">${bi(de,en,'h3')}${bi(description,english,'p')}<a href="contact.html?request=${encodeURIComponent('Produktbereich: '+de)}">${bi('Projekt anfragen','Discuss your project')}</a></div></article>`).join('');
home=home.replace(/<div class="en-product-grid" id="portfolio-grid">[\s\S]*?<\/div>(?=<p class="en-no-results")/,`<div class="en-product-grid" id="portfolio-grid">${grid}</div>`);
home=home.replace('<span>Europa</span>','<span data-de="Europa" data-en="Europe">Europa</span>');
fs.writeFileSync(path.join(root,'assets/home-redesign.html'),home);
const appPath=path.join(root,'assets/app.js');let app=fs.readFileSync(appPath,'utf8');
const start=app.indexOf('const HOME='),end=app.indexOf('\n',start);
if(start<0||end<0)throw Error('Homepage template marker missing');
app=app.slice(0,start)+'const HOME='+JSON.stringify(home)+';'+app.slice(end);
// The new homepage already includes the worldwide and assistant sections.
app=app.replace(/^PAGES\.home=PAGES\.home\.replace[^\n]*\n/m,'');
app=app.replace('<nav class="links">','<nav class="links" id="site-menu" aria-label="Hauptnavigation" data-label-de="Hauptnavigation" data-label-en="Main navigation">');
app=app.replace('id="menuBtn" aria-expanded','id="menuBtn" aria-controls="site-menu" aria-expanded');
fs.writeFileSync(appPath,app);
const version='20261209';
function motionVersion(source) {
  return source.replace(/(assets\/(?:scroll-journey|motion)\.(?:css|js)|assets\/brand-motion-hd\.css)\?v=\d+/g, `$1?v=${version}`);
}
for(const name of fs.readdirSync(root).filter(n=>n.endsWith('.html'))){
 let html=motionVersion(fs.readFileSync(path.join(root,name),'utf8'));
 html=html.replace(/<link rel="stylesheet" href="assets\/redesign(?:-pages)?\.css[^>]*>/g,'');
 html=html.replace('</head>',`<link rel="stylesheet" href="assets/redesign.css?v=${version}"><link rel="stylesheet" href="assets/redesign-pages.css?v=${version}"></head>`);
 html=html.replace(/<script src="assets\/redesign\.js[^>]*><\/script>/g,'');
 html=html.replace('</body>',`<script src="assets/redesign.js?v=${version}"></script></body>`);
 html=html.replace(/(assets\/app\.js)(?:\?[^" ]*)?/g,`$1?v=${version}`);
 if(name==='index.html'){
   html=html.replace(/(<main[^>]*id="initial-content"[^>]*>)[\s\S]*?(<\/main>)/,'$1'+home+'$2');
   html=html.replace(/(<meta name="theme-color" content=")[^"]+/, '$1#091747');
   html=html.replace(/<meta property="og:image"[^>]*>/g,'<meta property="og:image" content="https://euro-nexusion.de/assets/hero/server-racks-1920.webp">');
   let imageSeen=false;html=html.replace(/<meta property="og:image"[^>]*>/g,tag=>{if(imageSeen)return '';imageSeen=true;return tag;});
   html=html.replace(/<meta property="og:image:(?:width|height|alt)"[^>]*>/g,'');
   html=html.replace('</head>','<meta property="og:image:width" content="1920"><meta property="og:image:height" content="1080"><meta property="og:image:alt" content="Server- und Netzwerkinfrastruktur — Euro Nexusion"></head>');
 }
 fs.writeFileSync(path.join(root,name),html);
}
const generator=path.join(root,'scripts/build-brands.cjs');let gen=motionVersion(fs.readFileSync(generator,'utf8'));
gen=gen.replace(/<link rel="stylesheet" href="assets\/redesign(?:-pages)?\.css[^>]*>/g,'').replace('</head>',`<link rel="stylesheet" href="assets/redesign.css?v=${version}"><link rel="stylesheet" href="assets/redesign-pages.css?v=${version}"></head>`);
gen=gen.replace(/<script src="assets\/redesign\.js[^>]*><\/script>/g,'').replace('</body>',`<script src="assets/redesign.js?v=${version}"></script></body>`).replace(/(assets\/app\.js)(?:\?[^" ]*)?/g,`$1?v=${version}`);fs.writeFileSync(generator,gen);
console.log('Rebuilt bilingual homepage and shared redesign includes.');
