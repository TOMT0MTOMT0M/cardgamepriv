"""Gros manques du Gaming (14/12, Hugo) : GTA VI, anciens GTA, Marvel Rivals, Honkai Star Rail, Zenless Zone Zero, Wuthering Waves.
Rend la liste [(famille id, famille, nom, étoiles, source)] ; source = ('mw', api, page[, fichier]) ou ('url', adresse)."""
import json, urllib.request
UA = {'User-Agent': 'Mozilla/5.0 (compatible; card-collection-bot/1.0)'}
GTA, MR, WW = 'https://gta.wiki/api.php', 'https://marvelrivals.wiki.gg/api.php', 'https://wutheringwaves.wiki.gg/api.php'


def js(u):
    return json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read().decode('utf8'))


def lot(txt):
    """« page[=nom affiché] étoiles | … »"""
    for x in txt.replace('\n', ' ').split('|'):
        x = x.strip()
        if x:
            p, s = x.rsplit(' ', 1)
            page, _, nom = p.partition('=')
            yield page.strip(), (nom or page).strip(), int(s)


# Lucia, Jason et la jaquette existent déjà (6★). Tomás (fils des héros) laissé de côté : révélation de l'histoire.
GTA6 = """Cal Hampton 5 | Boobie Ike 5 | Dre'Quan Priest 4 | Raul Bautista 5 | Brian Heder 4 | Bae-Luxe 4 | Roxy=Roxy (GTA VI) 4 | Real Dimez 4 |
Lori Heder 2 | Mia Caminos 3 | Aldo Méndez 4 | Giorgio Gallo 4 | Abraham Gonzalez 3 | Andrea=Andrea (GTA VI) 2 | Andrés de León 2 | Donnie Carter 3 |
Karim=Karim (GTA VI) 2 | Katerina Rosselli 3 | Kordell Grant 3 | Mattia Tauro 3 | Nate Bozer 2 | Valentina=Valentina (GTA VI) 2 | Wyman 2 | Dunk Porter 1 | DWNPLY 3 |
Kenton Rees 1 | Nicole Park 1 | Moses Watkins 1 | Raina Koleva 1 | Randy Kozlov 1 | Tyrone Russo 1 | Vinny Capsik 1 | Yasmani Cabrera 1 | Benedict Halifax 1 | Dardan 1 |
Francisco Delgado 1 | Gustavo Herrera 1 | Pilot Pete 1 | Macca the Gator=Macca l'alligator 4 | Chunkee the Manatee=Chunkee le lamantin 2 | Pinche the Crab=Pinche le crabe 2 |
Vice City (HD Universe)=Vice City (GTA VI) 6 | State of Leonida=État de Leonida 5 | Leonida Keys 4 | Port Gellhorn 3 | Grassrivers 3 | Ambrosia=Ambrosia (Leonida) 3 | Mount Kalaga National Park=Mont Kalaga 3 |
Only Raw Records 2 | Jack of Hearts 2 | Ocean Beach=Ocean Beach (GTA VI) 3"""
GTAV = """Ryder=Ryder (GTA) 4 | Roman Bellic 4 | Sweet=Sweet (GTA) 3 | Frank Tenpenny 4 | OG Loc 3 | Cesar Vialpando 3 | Lance Vance 3 | Ken Rosenberg 2 | Ricardo Diaz 3 | Brucie Kibbutz 3 |
Lester Crest 4 | Chop=Chop (GTA) 3 | Wade Hebert 2 | Ron Jakowski 2 | Amanda De Santa 2 | Jimmy De Santa 2 | Tracey De Santa 2 | Steve Haines 1 | Dave Norton 1 | Devin Weston 2 |
Toni Cipriani 2 | Victor Vance 2 | Kate McReary 1 | Packie McReary 2 | Little Jacob 3 | Johnny Klebitz 3 | Luis Fernando Lopez 3 | Gay Tony 3 | Dimitri Rascalov 2 |
Kendl Johnson 2 | The Truth=The Truth (GTA) 2 | Wu Zi Mu 2 | Mike Toreno 2 | Eddie Pulaski 1 | Phil Cassidy 2 | Mercedes Cortez 1 | Asuka Kasen 1 | 8-Ball=8-Ball (GTA) 2 | Salvatore Leone 2 |
Stretch=Stretch (GTA V) 1 | Los Santos=Los Santos 4 | Liberty City (HD Universe)=Liberty City 4 | San Andreas (3D Universe)=San Andreas 3 | Infernus=Infernus (GTA) 3 | Rhino=Rhino (GTA) 3 | Jetpack=Jetpack (GTA) 4 | Grove Street Families=Grove Street 5 | Ballas 3"""
RIVALS = """Spider-Man 5 | Iron Man 5 | Jeff The Landshark=Jeff le requin 6 | Luna Snow 6 | Venom 5 | Wolverine 5 | Deadpool 5 | Invisible Woman=La Femme Invisible 5 | Psylocke 5 | Magik 5 | Doctor Strange 4 | Black Panther 4 |
Captain America 4 | Hulk 4 | Thor 4 | Loki 4 | Scarlet Witch 4 | Hela 4 | Magneto 4 | Storm=Tornade 4 | Emma Frost 4 | Phoenix 4 | Gambit 4 | Rogue=Malicia 4 | Daredevil 4 | Cloak & Dagger=La Cape & l'Épée 4 |
Rocket Raccoon 4 | Groot 4 | Peni Parker 4 | Black Widow 3 | Winter Soldier=Le Soldat de l'hiver 4 | The Punisher=Punisher 4 | Star-Lord 3 | Mantis 3 | Moon Knight 3 | Namor 3 | Hawkeye 3 | Adam Warlock 3 | Squirrel Girl 3 | Human Torch=La Torche Humaine 3 |
Mister Fantastic 3 | The Thing=La Chose 3 | Iron Fist 2 | Ultron 3 | Blade 3 | Angela 2 | Elsa Bloodstone 2 | White Fox 2"""
SR = {6: 'Kafka|Luciole|Achéron', 5: "Louve d'argent|Jingliu|Robin|Castorice|Phaénon|Sparkle|Ruan Mei|Aventurine|Nocterna|Cyrène|La Grande Herta",
      4: 'March 7th|Seele|Blade|Cygne noir|Feixiao|Jing Yuan|Sunday|Fu Xuan|Hyacine|Mydei|Tribbie|Aglaé|Himeko|Bronya|Dr Ratio|Jade|Dan Heng • Imbibitor Lunae|Huohuo|Topaz et Compti',
      3: 'Dan Heng|Welt|Gepard|Clara|Luocha|Yanqing|Bailu|Jiaoqiu|Yunli|Lingsha|Argenti|Le Fossoyeur|Rappa|Le Dahlia|Anaxa|Cipher|Hysilens|Cérydra|Herta|Tingyun|Gallagher|Pérégrine|Sparxie|Yao Guang|Perle|Dan Heng • Permansor Terrae',
      2: 'Serval|Natasha|Pela|Sampo|Hook|Lynx|Asta|Qingque|Sushang|Guinaifen|Yukong|Xueyi|Hanya|Moze|Micha|Ashveil|Evanescia', 1: 'Arlan|Luka'}
ZZ = {6: 'Miyabi', 5: 'Ellen|Jane|Yixuan|Viviane|Evelyne|Astra Yao|Ye Shunguang', 4: "Nicole|Anby|Zhu Yuan|Lycaon|Burnice|César|Yanagi|Alice|Soldat 0 - Anby|Gâchette|Soldat 11|Nekomata|Billy",
      3: 'Qingyi|Grace|Koleda|Rina|Lighter|Hugo|Harumasa|Yuzuha|Ju Fufu|Lucia|Seed|Orphie & Magus|Yidhari|Dialyn|Zhao|Piper|Lucy', 2: 'Corin|Soukaku|Pulchra|Pan Yinhu|Manato|Banyue|Aria|Sunniva|Nangong Yu|Cissia|Billy - Stellaire', 1: 'Anton|Ben|Seth'}
WUWA = """Rover 4 | Jinhsi 5 | Camellya 6 | Shorekeeper=La Gardienne du rivage 5 | Changli 5 | Carlotta 5 | Cartethyia 6 | Phoebe 4 | Phrolova 5 | Cantarella 4 | Zani 4 | Yinlin 4 | Jiyan 4 | Xiangli Yao 4 | Roccia 3 | Brant 3 |
Ciaccona 3 | Lupa 4 | Augusta 4 | Iuno 4 | Galbrena 3 | Qiuyuan 3 | Chisa 4 | Zhezhi 3 | Encore 3 | Verina 3 | Calcharo 3 | Lingyang 2 | Jianxin 2 | Lynae 3 | Mornye 2 | Aemeath 4 | Luuk Herssen 2 |
Baizhi 2 | Yangyang 2 | Sanhua 2 | Danjin 2 | Mortefi 1 | Chixia 2 | Taoqi 1 | Aalto 1 | Yuanwu 1 | Youhu 1 | Lumi 1 | Buling 1"""
MAX = [('gta', 'GTA', GTA6, GTA), ('gta', 'GTA', GTAV, GTA)]


def liste():
    out = []
    for fam, lab, txt, api in MAX:
        out += [('jv-' + fam, lab, n, s, ('mw', api, p)) for p, n, s in lot(txt)]
    out += [('jv-marvel-rivals', 'Marvel Rivals', n, s, ('file', MR, [f'{p} Prestige Artwork.png', f'{p} Full Body Artwork.png'])) for p, n, s in lot(RIVALS)]
    out += [('jv-wuthering-waves', 'Wuthering Waves', n, s, ('mw', WW, p)) for p, n, s in lot(WUWA)]
    sr = js('https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/index_min/fr/characters.json')
    ids = {}
    for k, v in sr.items():
        ids.setdefault(v['name'].strip(), k)
    for s, t in SR.items():
        for n in t.split('|'):
            out.append(('jv-honkai-star-rail', 'Honkai: Star Rail', n, s, ('url', f'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/image/character_portrait/{ids[n]}.png')))
    raw = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/zzz/'
    z, loc = js(raw + 'avatars.json'), js(raw + 'locs.json')['fr']
    img = {loc[v['Name']].replace(' ', ' ').replace('Bernice', 'Burnice').replace('Évelyne', 'Evelyne'): v['Image'] for v in z.values()}
    for s, t in ZZ.items():
        for n in t.split('|'):
            out.append(('jv-zenless-zone-zero', 'Zenless Zone Zero', n, s, ('url', 'https://enka.network' + img[n])))
    return out


if __name__ == '__main__':
    import collections, sys
    sys.stdout.reconfigure(encoding='utf8')
    L = liste()
    print(len(L), collections.Counter(x[1] for x in L), collections.Counter(x[3] for x in L))
