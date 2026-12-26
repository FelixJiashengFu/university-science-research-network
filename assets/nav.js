/* Research Atlas site navigation. Include with <script src="<root>/assets/nav.js" data-root="<root>" defer>.
   Content pages (body[data-nav=bar]) get a sticky glass bar; full-screen tools get a floating glass menu.
   Every module in the bar, and every school in the "大学" list, can be dragged to a new position;
   the order is kept per browser (localStorage) and shared with the home page and the schools hub. */
(function () {
  const me = document.currentScript, root = (me && me.dataset.root) || ".";
  const R = p => root.replace(/\/$/, "") + "/" + p;
  // [key, number, name, path]
  const NAV = [
    ["schools", "01", "大学", "schools/"],
    ["canada", "01B", "加拿大", "canada/"],
    ["na-map", "02", "北美量化地图", "na-quantum-chem-map/"],
    ["na-top20", "03", "北美 Top 20", "top20/"],
    ["cn-map", "04", "中国量化地图", "cn-quantum-chem-map/"],
    ["cn-top20", "05", "中国 Top 20", "cn-top20/"],
    ["compare", "06", "中美对比", "compare/"],
    ["companies", "07", "中美企业", "na-companies/"],
  ];
  // [key, Chinese name, original name, country, path, optional Canadian region and search terms]
  const SCHOOLS = [
    ["uoft", "多伦多大学", "University of Toronto", "CA", "uoft/", "ON", "U of T UTSG UTSC UTM Toronto Scarborough Mississauga 多大 士嘉堡 密西沙加 Toronto / Mississauga"],
    ["stanford", "斯坦福大学", "Stanford University", "US", "stanford/"],
    ["waterloo", "滑铁卢大学", "University of Waterloo", "CA", "waterloo/", "ON", "UW UWaterloo 滑大 Waterloo"],
    ["uiuc", "伊利诺伊大学厄巴纳-香槟分校", "University of Illinois Urbana-Champaign", "US", "uiuc/"],
    ["udem", "蒙特利尔大学", "Université de Montréal", "CA", "udem/", "QC", "University of Montreal UdeM 蒙大 Montréal"],
    ["mcmaster", "麦克马斯特大学", "McMaster University", "CA", "mcmaster/", "ON", "Mac 麦马 麦玛斯特大学 Hamilton"],
    ["ualberta", "阿尔伯塔大学", "University of Alberta", "CA", "ualberta/", "AB", "U of A 阿尔伯塔大学 艾伯塔大学 阿大 Edmonton"],
    ["umich", "密歇根大学", "University of Michigan", "US", "umich/"],
    ["ucsb", "加州大学圣塔芭芭拉分校", "UC Santa Barbara", "US", "ucsb/"],
    ["mcgill", "麦吉尔大学", "McGill University", "CA", "mcgill/", "QC", "McGill 麦基尔大学 Montréal / Sainte-Anne-de-Bellevue"],
    ["ucla", "加州大学洛杉矶分校", "UCLA", "US", "ucla/"],
    ["utaustin", "得克萨斯大学奥斯汀分校", "UT Austin", "US", "utaustin/"],
    ["upenn", "宾夕法尼亚大学", "University of Pennsylvania", "US", "upenn/"],
    ["northwestern", "西北大学", "Northwestern University", "US", "northwestern/"],
    ["ubc", "不列颠哥伦比亚大学", "University of British Columbia", "CA", "ubc/", "BC", "UBC UBCO Vancouver Okanagan 英属哥伦比亚大学 卑诗大学 University of British Columbia (The) Vancouver / Kelowna"],
    ["mit", "麻省理工学院", "MIT", "US", "schools/mit/"],
    ["harvard", "哈佛大学", "Harvard University", "US", "schools/harvard/"],
    ["caltech", "加州理工学院", "Caltech", "US", "schools/caltech/"],
    ["berkeley", "加州大学伯克利分校", "UC Berkeley", "US", "schools/berkeley/"],
    ["princeton", "普林斯顿大学", "Princeton University", "US", "schools/princeton/"],
    ["uchicago", "芝加哥大学", "University of Chicago", "US", "schools/uchicago/"],
    ["columbia", "哥伦比亚大学", "Columbia University", "US", "schools/columbia/"],
    ["yale", "耶鲁大学", "Yale University", "US", "schools/yale/"],
    ["cornell", "康奈尔大学", "Cornell University", "US", "schools/cornell/"],
    ["tsinghua", "清华大学", "Tsinghua University", "CN", "schools/tsinghua/"],
    ["pku", "北京大学", "Peking University", "CN", "schools/pku/"],
    ["ustc", "中国科学技术大学", "USTC", "CN", "schools/ustc/"],
    ["fudan", "复旦大学", "Fudan University", "CN", "schools/fudan/"],
    ["sjtu", "上海交通大学", "Shanghai Jiao Tong University", "CN", "schools/sjtu/"],
    ["zju", "浙江大学", "Zhejiang University", "CN", "schools/zju/"],
    ["nju", "南京大学", "Nanjing University", "CN", "schools/nju/"],
    ["whu", "武汉大学", "Wuhan University", "CN", "schools/whu/"],
    ["sysu", "中山大学", "Sun Yat-sen University", "CN", "schools/sysu/"],
    // BEGIN Canadian entries
    ["acadia", "阿卡迪亚大学", "Acadia University", "CA", "canada/acadia/", "NS", "Wolfville"],
    ["algoma", "阿尔戈马大学", "Algoma University", "CA", "canada/algoma/", "ON", "Sault Ste. Marie"],
    ["athabasca", "阿萨巴斯卡大学", "Athabasca University", "CA", "canada/athabasca/", "AB", "Athabasca"],
    ["bishops", "毕索大学", "Bishop's University", "CA", "canada/bishops/", "QC", "Bishop’s University Sherbrooke"],
    ["brandon", "布兰登大学", "Brandon University", "CA", "canada/brandon/", "MB", "Brandon"],
    ["brock", "布鲁克大学", "Brock University", "CA", "canada/brock/", "ON", "Brock 布洛克大学 St. Catharines"],
    ["campion", "坎皮恩学院", "Campion College", "CA", "canada/campion/", "SK", "Regina"],
    ["cmu", "加拿大门诺大学", "Canadian Mennonite University", "CA", "canada/cmu/", "MB", "Winnipeg"],
    ["cbu", "卡普顿大学", "Cape Breton University", "CA", "canada/cbu/", "NS", "Cape Breton University 布雷顿角大学 Sydney"],
    ["capilano", "卡皮拉诺大学", "Capilano University", "CA", "canada/capilano/", "BC", "North Vancouver"],
    ["carleton", "卡尔顿大学", "Carleton University", "CA", "canada/carleton/", "ON", "Carleton 卡尔顿 Ottawa"],
    ["concordia", "康考迪亚大学", "Concordia University", "CA", "canada/concordia/", "QC", "Concordia 蒙特利尔 康大 Montréal"],
    ["cue", "埃德蒙顿康考迪亚大学", "Concordia University of Edmonton", "CA", "canada/cue/", "AB", "Concordia University of Edmonton Edmonton"],
    ["dal", "达尔豪斯大学", "Dalhousie University", "CA", "canada/dal/", "NS", "Dalhousie 戴尔豪斯大学 达尔豪西大学 Halifax"],
    ["ecuad", "艾米丽卡尔艺术与设计大学", "Emily Carr University of Art and Design", "CA", "canada/ecuad/", "BC", "Emily Carr University of Art + Design Vancouver"],
    ["fnuniv", "加拿大第一民族大学", "First Nations University of Canada", "CA", "canada/fnuniv/", "SK", "Regina"],
    ["hec", "蒙特利尔高等商学院", "HEC Montréal", "CA", "canada/hec/", "QC", "HEC Montréal Montréal"],
    ["huron", "休伦大学学院", "Huron University College", "CA", "canada/huron/", "ON", "London"],
    ["inrs", "魁北克国立科学研究院", "Institut national de la recherche scientifique", "CA", "canada/inrs/", "QC", "INRS Québec Québec / Laval / Montréal / Varennes"],
    ["kingswestern", "西安大略大学国王大学学院", "King’s University College at Western University", "CA", "canada/kingswestern/", "ON", "London"],
    ["kpu", "昆特兰理工大学", "Kwantlen Polytechnic University", "CA", "canada/kpu/", "BC", "Surrey"],
    ["lakehead", "湖首大学", "Lakehead University", "CA", "canada/lakehead/", "ON", "Thunder Bay"],
    ["laurentian", "劳伦森大学", "Laurentian University", "CA", "canada/laurentian/", "ON", "Université Laurentienne Sudbury"],
    ["luther", "路德学院", "Luther College", "CA", "canada/luther/", "SK", "Regina"],
    ["macewan", "麦克尤恩大学", "MacEwan University", "CA", "canada/macewan/", "AB", "Edmonton"],
    ["mun", "纽芬兰纪念大学", "Memorial University of Newfoundland", "CA", "canada/mun/", "NL", "MUN Memorial University of Newfoundland and Labrador Grenfell Labrador Marine Institute 纽芬兰与拉布拉多纪念大学 St. John's / Corner Brook / Happy Valley-Goose Bay"],
    ["mta", "蒙特艾莉森大学", "Mount Allison University", "CA", "canada/mta/", "NB", "Sackville"],
    ["mru", "皇家山大学", "Mount Royal University", "CA", "canada/mru/", "AB", "MRU 皇家山大学 Calgary"],
    ["msvu", "圣文森特山大学", "Mount Saint Vincent University", "CA", "canada/msvu/", "NS", "Halifax"],
    ["nipissing", "尼皮辛大学", "Nipissing University", "CA", "canada/nipissing/", "ON", "Nipissing 尼皮星大学 North Bay"],
    ["nscad", "新斯科舍艺术与设计大学", "NSCAD University", "CA", "canada/nscad/", "NS", "Halifax"],
    ["ocad", "安大略艺术与设计大学", "OCAD University", "CA", "canada/ocad/", "ON", "OCAD U Ontario College of Art and Design Toronto"],
    ["ontariotech", "安大略理工大学", "Ontario Tech University", "CA", "canada/ontariotech/", "ON", "UOIT University of Ontario Institute of Technology 安省理工大学 Oshawa"],
    ["polytechnique", "蒙特利尔理工学院", "Polytechnique Montréal", "CA", "canada/polytechnique/", "QC", "Polytechnique Montréal Montreal Polytechnic Montréal"],
    ["queens", "女王大学", "Queen's University", "CA", "canada/queens/", "ON", "Queen’s University 皇后大学 女皇大学 Queens University Kingston"],
    ["redeemer", "救赎主大学", "Redeemer University", "CA", "canada/redeemer/", "ON", "Ancaster"],
    ["rmc", "加拿大皇家军事学院", "Royal Military College of Canada", "CA", "canada/rmc/", "ON", "RMC CMR Collège militaire royal du Canada Kingston"],
    ["rru", "皇家路大学", "Royal Roads University", "CA", "canada/rru/", "BC", "Victoria"],
    ["smu", "圣玛丽大学（哈利法克斯）", "Saint Mary's University", "CA", "canada/smu/", "NS", "Saint Mary’s University Halifax Halifax"],
    ["sfu", "西蒙菲莎大学", "Simon Fraser University", "CA", "canada/sfu/", "BC", "SFU 西蒙弗雷泽大学 西门菲沙大学 西蒙菲沙大学 Burnaby"],
    ["stfx", "圣弗朗西斯泽维尔大学", "St. Francis Xavier University", "CA", "canada/stfx/", "NS", "StFX St Francis Xavier University 圣弗朗西斯泽维尔大学 Antigonish"],
    ["stjeromes", "圣杰罗姆大学", "St. Jerome's University", "CA", "canada/stjeromes/", "ON", "St. Jerome’s University Waterloo"],
    ["stmuc", "圣玛丽大学（卡尔加里）", "St. Mary's University", "CA", "canada/stmuc/", "AB", "St Mary’s University Calgary St. Mary’s University Calgary"],
    ["stpauls", "曼尼托巴大学圣保罗学院", "St. Paul’s College", "CA", "canada/stpauls/", "MB", "Winnipeg"],
    ["stm", "圣托马斯莫尔学院", "St. Thomas More College", "CA", "canada/stm/", "SK", "Saskatoon"],
    ["stthomas", "圣托马斯大学", "St. Thomas University", "CA", "canada/stthomas/", "NB", "Fredericton"],
    ["kingsu", "国王大学（埃德蒙顿）", "The King's University", "CA", "canada/kingsu/", "AB", "King’s University (The) Edmonton"],
    ["tru", "汤姆逊河大学", "Thompson Rivers University", "CA", "canada/tru/", "BC", "TRU 汤普森河大学 Kamloops"],
    ["tmu", "多伦多都会大学", "Toronto Metropolitan University", "CA", "canada/tmu/", "ON", "Ryerson University 瑞尔森大学 多伦多城市大学 Toronto"],
    ["trent", "特伦特大学", "Trent University", "CA", "canada/trent/", "ON", "Peterborough"],
    ["twu", "西三一大学", "Trinity Western University", "CA", "canada/twu/", "BC", "TWU 特里尼蒂西部大学 Langley"],
    ["ucalgary", "卡尔加里大学", "University of Calgary", "CA", "canada/ucalgary/", "AB", "UCalgary U of C 卡大 卡加利大学 Calgary"],
    ["guelph", "圭尔夫大学", "University of Guelph", "CA", "canada/guelph/", "ON", "U of G 贵湖大学 Guelph"],
    ["ukings", "国王学院大学（哈利法克斯）", "University of King's College", "CA", "canada/ukings/", "NS", "University of King’s College Halifax"],
    ["uleth", "莱斯布里奇大学", "University of Lethbridge", "CA", "canada/uleth/", "AB", "U of L Ulethbridge Lethbridge"],
    ["umanitoba", "曼尼托巴大学", "University of Manitoba", "CA", "canada/umanitoba/", "MB", "U of M UM 曼大 曼尼托巴省大学 Winnipeg"],
    ["unb", "新不伦瑞克大学", "University of New Brunswick", "CA", "canada/unb/", "NB", "UNB UNBSJ Saint John Fredericton 纽宾士域大学 Fredericton / Saint John"],
    ["unbc", "北不列颠哥伦比亚大学", "University of Northern British Columbia", "CA", "canada/unbc/", "BC", "UNBC 北英属哥伦比亚大学 Prince George"],
    ["uottawa", "渥太华大学", "University of Ottawa", "CA", "canada/uottawa/", "ON", "University of Ottawa Université d’Ottawa 渥大 Ottawa"],
    ["upei", "爱德华王子岛大学", "University of Prince Edward Island", "CA", "canada/upei/", "PE", "Charlottetown"],
    ["regina", "里贾纳大学", "University of Regina", "CA", "canada/regina/", "SK", "U of R University of Regina 里贾那大学 Regina"],
    ["usask", "萨斯喀彻温大学", "University of Saskatchewan", "CA", "canada/usask/", "SK", "USask 萨省大学 萨斯喀彻温省大学 Saskatoon"],
    ["stmikes", "圣迈克尔学院大学", "University of St. Michael's College", "CA", "canada/stmikes/", "ON", "University of St. Michael’s College Toronto"],
    ["sudbury", "萨德伯里大学", "University of Sudbury", "CA", "canada/sudbury/", "ON", "Sudbury"],
    ["ufv", "菲沙河谷大学", "University of the Fraser Valley", "CA", "canada/ufv/", "BC", "Abbotsford"],
    ["trinity-to", "多伦多三一学院", "University of Trinity College", "CA", "canada/trinity-to/", "ON", "U of T Trinity College Toronto"],
    ["uvic", "维多利亚大学", "University of Victoria", "CA", "canada/uvic/", "BC", "UVic Victoria"],
    ["windsor", "温莎大学", "University of Windsor", "CA", "canada/windsor/", "ON", "Windsor"],
    ["uwinnipeg", "温尼伯大学", "University of Winnipeg", "CA", "canada/uwinnipeg/", "MB", "UWinnipeg 温尼辟大学 University of Winnipeg (The) Winnipeg"],
    ["moncton", "蒙克顿大学", "Université de Moncton", "CA", "canada/moncton/", "NB", "U de M Moncton / Edmundston / Shippagan"],
    ["stboniface", "圣博尼法斯大学", "Université de Saint-Boniface", "CA", "canada/stboniface/", "MB", "USB University of Saint-Boniface Winnipeg"],
    ["sherbrooke", "舍布鲁克大学", "Université de Sherbrooke", "CA", "canada/sherbrooke/", "QC", "University of Sherbrooke 谢布鲁克大学 施布鲁克大学 Sherbrooke"],
    ["uq", "魁北克大学（校网）", "Université du Québec", "CA", "canada/uq/", "QC", "Université du Québec University of Quebec 魁大 Québec"],
    ["uqat", "魁北克大学阿比蒂比－泰米斯卡明格分校", "Université du Québec en Abitibi-Témiscamingue", "CA", "canada/uqat/", "QC", "Université du Québec en Abitibi-Témiscamingue (UQAT) Rouyn-Noranda"],
    ["uqo", "魁北克大学乌塔韦分校", "Université du Québec en Outaouais", "CA", "canada/uqo/", "QC", "Gatineau"],
    ["uqac", "魁北克大学希库蒂米分校", "Université du Québec à Chicoutimi", "CA", "canada/uqac/", "QC", "Université du Québec à Chicoutimi (UQAC) Chicoutimi"],
    ["uqam", "魁北克大学蒙特利尔分校", "Université du Québec à Montréal", "CA", "canada/uqam/", "QC", "UQÀM UQAM Université du Québec à Montréal (UQAM) University of Quebec in Montreal Montréal"],
    ["uqar", "魁北克大学里穆斯基分校", "Université du Québec à Rimouski", "CA", "canada/uqar/", "QC", "Université du Québec à Rimouski (UQAR) Rimouski"],
    ["uqtr", "魁北克大学三河分校", "Université du Québec à Trois-Rivières", "CA", "canada/uqtr/", "QC", "Université du Québec à Trois-Rivières (UQTR) Trois-Rivières"],
    ["ulaval", "拉瓦尔大学", "Université Laval", "CA", "canada/ulaval/", "QC", "Laval University 拉瓦勒大学 Québec"],
    ["augs", "圣安娜大学", "Université Sainte-Anne", "CA", "canada/augs/", "NS", "Pointe-de l'Église"],
    ["teluq", "魁北克远程大学", "Université TÉLUQ", "CA", "canada/teluq/", "QC", "Université TÉLUQ Québec"],
    ["viu", "温哥华岛大学", "Vancouver Island University", "CA", "canada/viu/", "BC", "Nanaimo"],
    ["victoria-to", "多伦多维多利亚大学", "Victoria University in the University of Toronto", "CA", "canada/victoria-to/", "ON", "Toronto"],
    ["western", "西安大略大学", "Western University", "CA", "canada/western/", "ON", "UWO Western Ontario 韦仕敦大学 西大 London"],
    ["laurier", "劳里埃大学", "Wilfrid Laurier University", "CA", "canada/laurier/", "ON", "WLU 威尔弗里德·劳里埃大学 威尔弗里德劳里埃大学 Waterloo"],
    ["york", "约克大学", "York University", "CA", "canada/york/", "ON", "YorkU 约克 Toronto"],
    ["yukon", "育空大学", "Yukon University", "CA", "canada/yukon/", "YT", "Whitehorse"],
    ["ets", "蒙特利尔高等技术学院", "École de technologie supérieure", "CA", "canada/ets/", "QC", "Montréal"],
    ["enap", "魁北克国立公共管理学院", "École nationale d'administration publique", "CA", "canada/enap/", "QC", "École nationale d’administration publique Québec"],
    ["adlergrad", "阿德勒研究生专业学院", "Adler Graduate Professional School Inc.", "CA", "canada/adlergrad/", "ON", "Toronto"],
    ["auarts", "阿尔伯塔艺术大学", "Alberta University of the Arts", "CA", "canada/auarts/", "AB", "Calgary"],
    ["ambrose", "安布罗斯大学", "Ambrose University", "CA", "canada/ambrose/", "AB", "Calgary"],
    ["assumption", "圣母升天大学", "Assumption University", "CA", "canada/assumption/", "ON", "Windsor"],
    ["ast", "大西洋神学院", "Atlantic School of Theology", "CA", "canada/ast/", "NS", "Halifax"],
    ["beal", "贝尔大学加拿大分校", "Beal University Canada", "CA", "canada/beal/", "NB", "Beal University Canada Sackville"],
    ["booth", "布斯大学学院", "Booth University College", "CA", "canada/booth/", "MB", "Winnipeg"],
    ["burman", "伯曼大学", "Burman University", "CA", "canada/burman/", "AB", "Lacombe"],
    ["grebel", "康拉德·格雷贝尔大学学院", "Conrad Grebel University College", "CA", "canada/grebel/", "ON", "Waterloo"],
    ["crandall", "克兰德尔大学", "Crandall University", "CA", "canada/crandall/", "NB", "Moncton"],
    ["emmanuel-vic", "以马内利学院", "Emmanuel College of Victoria University", "CA", "canada/emmanuel-vic/", "ON", "Toronto"],
    ["gdi", "加布里埃尔·杜蒙原住民研究与应用研究所", "Gabriel Dumont Institute of Native Studies and Applied Research", "CA", "canada/gdi/", "SK", "Gabriel Dumont Institute GDI Saskatoon"],
    ["huntington", "亨廷顿大学", "Huntington University", "CA", "canada/huntington/", "ON", "Sudbury"],
    ["ibu", "国际商科大学", "International Business University", "CA", "canada/ibu/", "ON", "Toronto"],
    ["kingswood", "金斯伍德大学", "Kingswood University", "CA", "canada/kingswood/", "NB", "Sussex"],
    ["lacite-regina", "里贾纳大学法语学院", "La Cité universitaire francophone", "CA", "canada/lacite-regina/", "SK", "Regina"],
    ["maritimechristian", "海事基督教学院", "Maritime Christian College", "CA", "canada/maritimechristian/", "PE", "Charlottetown"],
    ["martinluther", "马丁·路德大学学院", "Martin Luther University College", "CA", "canada/martinluther/", "ON", "Waterloo"],
    ["nosm", "北安大略医科大学", "NOSM University", "CA", "canada/nosm/", "ON", "Thunder Bay"],
    ["pcu", "太平洋海岸职场健康科学大学", "Pacific Coast University for Workplace Health Sciences", "CA", "canada/pcu/", "BC", "Port Alberni"],
    ["providence", "普罗维登斯大学学院与神学院", "Providence University College and Theological Seminary", "CA", "canada/providence/", "MB", "Otterburne"],
    ["renison", "雷尼森大学学院", "Renison University College", "CA", "canada/renison/", "ON", "Waterloo"],
    ["rmcsj", "圣让皇家军事学院", "Royal Military College Saint-Jean", "CA", "canada/rmcsj/", "QC", "Collège militaire royal de Saint-Jean CMR Saint-Jean Saint-Jean-sur-Richelieu"],
    ["saintpaul", "圣保罗大学", "Saint Paul University", "CA", "canada/saintpaul/", "ON", "Université Saint-Paul Ottawa"],
    ["standrews-mb", "圣安德鲁学院（温尼伯）", "St. Andrew's College", "CA", "canada/standrews-mb/", "MB", "Winnipeg"],
    ["stpeters", "圣彼得学院", "St. Peter's College", "CA", "canada/stpeters/", "SK", "Muenster"],
    ["ssu", "圣斯蒂芬大学", "St. Stephen's University", "CA", "canada/ssu/", "NB", "St. Stephen"],
    ["thomasmore", "托马斯莫尔研究院", "Thomas More Institute", "CA", "canada/thomasmore/", "QC", "Montréal"],
    ["thorneloe", "索恩洛大学", "Thorneloe University", "CA", "canada/thorneloe/", "ON", "Sudbury"],
    ["theology-to", "多伦多神学院", "Toronto School of Theology", "CA", "canada/theology-to/", "ON", "Toronto"],
    ["tyndale", "天道大学（Tyndale）", "Tyndale University", "CA", "canada/tyndale/", "ON", "Toronto"],
    ["united", "联合学院", "United College", "CA", "canada/united/", "ON", "Waterloo"],
    ["ucw", "加拿大西部大学", "University Canada West", "CA", "canada/ucw/", "BC", "UCW Vancouver"],
    ["ucn", "北方大学学院", "University College of the North", "CA", "canada/ucn/", "MB", "Thompson"],
    ["bluequills", "蓝羽大学", "University nuhelot’įne thaiyots’į nistameyimâkanak Blue Quills", "CA", "canada/bluequills/", "AB", "St. Paul"],
    ["ufred", "弗雷德里克顿大学", "University of Fredericton", "CA", "canada/ufred/", "NB", "Fredericton"],
    ["guelphhumber", "圭尔夫－亨伯大学", "University of Guelph-Humber", "CA", "canada/guelphhumber/", "ON", "University of Guelph–Humber UofGH Toronto"],
    ["unf", "加拿大尼亚加拉瀑布大学", "University of Niagara Falls Canada", "CA", "canada/unf/", "ON", "UNFC Niagara Falls"],
    ["hearst", "赫斯特大学", "Université de Hearst", "CA", "canada/hearst/", "ON", "Hearst"],
    ["uof", "安大略法语大学", "Université de l’Ontario français", "CA", "canada/uof/", "ON", "Université de l’Ontario français Toronto"],
    ["yellowquill", "黄羽大学学院", "Yellowquill University College", "CA", "canada/yellowquill/", "MB", "Winnipeg"],
    ["yorkville", "约克维尔大学", "Yorkville University", "CA", "canada/yorkville/", "NB", "Fredericton / New Westminster / Concord"],
    // END Canadian entries
  ];
  const compact = value => String(value || "").toLowerCase().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g,"").replace(/[\s’'.,·‐‑\u2013\u2014_-]/g,"");
  const terms = new Map(SCHOOLS.map(s => [s[0], compact(s.slice(0,4).concat(s.slice(5)).join(" "))]));
  const isEnglish = () => document.documentElement.lang === "en";
  const englishNav = { schools:"Universities", canada:"Canada", "na-map":"N. America map", "na-top20":"N. America Top 20",
    "cn-map":"China map", "cn-top20":"China Top 20", compare:"China & US", companies:"Companies" };
  const FLAG = { US: "美", CA: "加", CN: "中" };

  /* ---------- persisted order ---------- */
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem("ra-order-" + k) || "null"); } catch (e) { return null; } },
    set(k, v) { try { v ? localStorage.setItem("ra-order-" + k, JSON.stringify(v)) : localStorage.removeItem("ra-order-" + k); } catch (e) {} },
  };
  function ordered(list, k) {
    const o = store.get(k); if (!Array.isArray(o)) return list.slice();
    const pos = new Map(o.map((key, i) => [key, i]));
    return list.slice().sort((a, b) => (pos.has(a[0]) ? pos.get(a[0]) : 999 + list.indexOf(a)) - (pos.has(b[0]) ? pos.get(b[0]) : 999 + list.indexOf(b)));
  }
  function save(k, keys) { store.set(k, keys); dispatchEvent(new CustomEvent("ra-order", { detail: { list: k, keys } })); }
  function reset(k) { store.set(k, null); dispatchEvent(new CustomEvent("ra-order", { detail: { list: k, keys: null } })); }

  /* ---------- drag to reorder (mouse: drag; touch/pen: long-press then drag) ---------- */
  let dragging = false;
  addEventListener("touchmove", e => { if (dragging) e.preventDefault(); }, { passive: false });
  function sortable(box, sel, onEnd) {
    box.addEventListener("pointerdown", e => {
      const it = e.target.closest(sel);
      if (!it || !box.contains(it) || e.button > 0 || e.target.closest("[data-nodrag]")) return;
      const touch = e.pointerType !== "mouse", sx = e.clientX, sy = e.clientY;
      let started = false, timer = null, tx = 0, ty = 0, gx = 0, gy = 0;
      const items = () => [...box.querySelectorAll(sel)].filter(n => n.parentNode === it.parentNode);
      const begin = () => {
        started = dragging = true;
        const r = it.getBoundingClientRect(); gx = sx - r.left; gy = sy - r.top;
        it.classList.add("ra-lift"); box.classList.add("ra-sorting");
        if (navigator.vibrate && touch) try { navigator.vibrate(8); } catch (_) {}
      };
      const place = (x, y) => {
        it.style.transform = "none"; const r = it.getBoundingClientRect();
        tx = x - gx - r.left; ty = y - gy - r.top; it.style.transform = `translate(${tx}px,${ty}px) scale(1.04)`;
      };
      const flip = (fn) => {
        const sib = items().filter(n => n !== it), before = new Map(sib.map(n => [n, n.getBoundingClientRect()]));
        fn();
        for (const n of sib) {
          const a = before.get(n), b = n.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
          if (!dx && !dy) continue;
          n.style.transition = "none"; n.style.transform = `translate(${dx}px,${dy}px)`;
          requestAnimationFrame(() => { n.style.transition = "transform .28s cubic-bezier(.2,.9,.3,1.2)"; n.style.transform = ""; });
        }
      };
      const move = ev => {
        if (!started) {
          if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > (touch ? 10 : 5)) { if (touch) return end(); begin(); } else return;
        }
        ev.preventDefault();
        it.style.pointerEvents = "none";
        const over = document.elementFromPoint(ev.clientX, ev.clientY), tgt = over && over.closest(sel);
        it.style.pointerEvents = "";
        if (tgt && tgt !== it && tgt.parentNode === it.parentNode) {
          const L = items(), a = L.indexOf(it), b = L.indexOf(tgt);
          flip(() => tgt.parentNode.insertBefore(it, a < b ? tgt.nextSibling : tgt));
        }
        place(ev.clientX, ev.clientY);
      };
      const end = () => {
        clearTimeout(timer);
        removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
        if (!started) return;
        dragging = false; box.classList.remove("ra-sorting");
        it.style.transition = "transform .3s cubic-bezier(.2,.9,.3,1.25)"; it.style.transform = "";
        setTimeout(() => { it.classList.remove("ra-lift"); it.style.transition = ""; }, 300);
        const stop = ev => { ev.preventDefault(); ev.stopPropagation(); };
        addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => removeEventListener("click", stop, true), 60);
        onEnd(items().map(n => n.dataset.key));
      };
      if (touch) timer = setTimeout(() => { begin(); place(sx, sy); }, 320);
      addEventListener("pointermove", move, { passive: false }); addEventListener("pointerup", end); addEventListener("pointercancel", end);
    });
    box.addEventListener("contextmenu", e => { if (dragging || e.target.closest(sel)) e.pointerType !== "mouse" && e.preventDefault(); });
    box.addEventListener("dragstart", e => e.preventDefault());
  }

  /* ---------- styles: liquid glass ---------- */
  const css = `
  :root{--glass:color-mix(in srgb,var(--raise,#fff) 58%,transparent);--glass-2:color-mix(in srgb,var(--raise,#fff) 78%,transparent);--glass-edge:rgba(255,255,255,.65);--glass-shade:rgba(20,30,40,.10);--glass-hi:rgba(255,255,255,.75)}
  @media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--glass:color-mix(in srgb,var(--raise,#1a242a) 52%,transparent);--glass-2:color-mix(in srgb,var(--raise,#1a242a) 80%,transparent);--glass-edge:rgba(255,255,255,.14);--glass-shade:rgba(0,0,0,.45);--glass-hi:rgba(255,255,255,.16)}}
  :root[data-theme="dark"]{--glass:color-mix(in srgb,var(--raise,#1a242a) 52%,transparent);--glass-2:color-mix(in srgb,var(--raise,#1a242a) 80%,transparent);--glass-edge:rgba(255,255,255,.14);--glass-shade:rgba(0,0,0,.45);--glass-hi:rgba(255,255,255,.16)}
  .ra-glass{background:var(--glass);-webkit-backdrop-filter:blur(22px) saturate(185%);backdrop-filter:blur(22px) saturate(185%);border:1px solid var(--glass-edge);box-shadow:inset 0 1px 0 var(--glass-hi),inset 0 -1px 0 rgba(0,0,0,.04),0 10px 30px var(--glass-shade)}
  .ra-bar{position:sticky;top:0;z-index:40;font-family:var(--body,system-ui);padding:8px 12px 0}
  .ra-bar .in{max-width:1180px;margin:0 auto;padding:0 8px 0 16px;display:flex;align-items:center;gap:14px;height:50px;border-radius:18px}
  .ra-brand{font:900 16px var(--display,serif);color:var(--ink,#1d262c)!important;white-space:nowrap;letter-spacing:.02em;text-decoration:none!important}
  .ra-brand span{color:var(--accent,#1f5f8b)}
  .ra-links{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;flex:1;padding:4px 2px;position:relative}
  .ra-links::-webkit-scrollbar{display:none}
  .ra-pill{white-space:nowrap;font-size:13px;color:var(--ink-2,#48545c);padding:6px 11px;border-radius:99px;text-decoration:none!important;border:1px solid transparent;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;cursor:grab;position:relative;background:transparent;font-family:inherit;display:inline-flex;align-items:center;gap:2px}
  .ra-pill i{font:500 10.5px var(--mono,monospace);font-style:normal;color:var(--muted,#6b767d);margin-right:4px}
  .ra-pill:hover{background:var(--glass-2);border-color:var(--glass-edge)}
  .ra-pill[aria-current]{color:var(--accent,#1f5f8b);background:var(--glass-2);border-color:var(--glass-edge);box-shadow:inset 0 1px 0 var(--glass-hi),0 2px 8px var(--glass-shade)}
  .ra-pill .car{font-size:9px;margin-left:4px;opacity:.7;transition:transform .2s}
  .ra-pill[aria-expanded="true"] .car{transform:rotate(180deg)}
  .ra-lift{z-index:5;cursor:grabbing!important;background:var(--glass-2)!important;border-color:var(--glass-edge)!important;box-shadow:inset 0 1px 0 var(--glass-hi),0 18px 40px var(--glass-shade)!important;-webkit-backdrop-filter:blur(26px) saturate(200%);backdrop-filter:blur(26px) saturate(200%)}
  .ra-sorting{cursor:grabbing}
  .ra-theme{font:500 12px var(--body,system-ui);border:1px solid var(--glass-edge);background:var(--glass-2);color:var(--ink,#1d262c);border-radius:99px;width:34px;height:32px;cursor:pointer;flex:none}
  .ra-pop{position:fixed;z-index:70;width:min(360px,calc(100vw - 24px));max-height:min(70vh,620px);overflow:auto;border-radius:20px;padding:10px;font-family:var(--body,system-ui);overscroll-behavior:contain}
  .ra-pop[hidden]{display:none}
  .ra-pop .hd{display:flex;justify-content:space-between;align-items:baseline;padding:4px 8px 8px;font-size:12px;color:var(--muted,#6b767d)}
  .ra-pop .hd b{font:600 15px var(--display,serif);color:var(--ink,#1d262c)}
  .ra-pop .ft{display:flex;justify-content:space-between;gap:8px;padding:8px 6px 2px;font-size:12.5px}
  .ra-pop .ft a,.ra-pop .ft button{color:var(--accent,#1f5f8b);background:none;border:0;font:inherit;cursor:pointer;padding:4px}
  .ra-sch{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}
  .ra-sch li{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:14px;border:1px solid transparent;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;position:relative}
  .ra-sch li[hidden]{display:none}
  .ra-pop .ra-pick-top{position:sticky;top:-10px;background:var(--raise,#fff);border-radius:11px;padding:4px 4px 9px;z-index:2}
  .ra-pop .ra-pick-top .hd a{color:var(--accent,#1f5f8b);font-size:12.5px;font-weight:500;max-width:65%}
  .ra-sch-search{display:block;border:1px solid var(--line,#aaa);color:var(--ink,#1d262c);border-radius:8px;background:var(--surface,#fff);font:14px var(--body,system-ui);padding:8px 10px;width:100%;box-sizing:border-box}
  .ra-pop .ra-none{padding:10px;color:var(--ink-2,#48545c);font-size:13px}
  .ra-fab .ra-pick-top{top:0}
  .ra-sch li:hover{background:var(--glass-2);border-color:var(--glass-edge)}
  .ra-sch .fl{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:700;color:#fff}
  .ra-sch .fl.US{background:var(--us,#2a78d6)}.ra-sch .fl.CA{background:var(--ca,#1baf7a)}.ra-sch .fl.CN{background:var(--cn,#e0542a)}
  .ra-sch .nm{flex:1;min-width:0;line-height:1.3}
  .ra-sch .nm a,.ra-sch .nm span.t{font-size:14px;color:var(--ink,#1d262c);text-decoration:none}
  .ra-sch .nm small{display:block;font-size:11px;color:var(--muted,#6b767d);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ra-sch .st{font-size:10.5px;padding:1px 7px;border-radius:99px;border:1px solid var(--line,#dedbd2);color:var(--muted,#6b767d);white-space:nowrap}
  .ra-sch .st.on{color:var(--accent,#1f5f8b);border-color:var(--accent,#1f5f8b)}
  .ra-sch .grip{color:var(--muted,#6b767d);opacity:.55;font-size:13px;letter-spacing:-2px}
  .ra-sch li[aria-current] .nm a{color:var(--accent,#1f5f8b);font-weight:500}
  .ra-fab{position:fixed;z-index:60;left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top,0px));font-family:var(--body,system-ui)}
  .ra-fab>button{font:500 12.5px var(--body,system-ui);color:var(--ink,#1d262c);border-radius:99px;padding:6px 14px;cursor:pointer}
  .ra-fab .menu{position:absolute;top:40px;left:50%;transform:translateX(-50%);border-radius:18px;padding:8px;min-width:240px;max-height:80vh;overflow:auto}
  .ra-fab .menu .ra-links{flex-direction:column;overflow:visible;padding:0}
  .ra-fab .menu .ra-pill{display:flex;padding:8px 10px;border-radius:12px;font-size:13.5px;color:var(--ink,#1d262c)}
  .ra-fab .menu .ra-pop{position:static;width:auto;max-height:none;box-shadow:none;border:0;background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none;padding:2px 0 6px 10px}
  .ra-fab .menu .home{display:block;padding:8px 10px;font-size:13.5px;color:var(--ink,#1d262c);text-decoration:none;border-radius:12px}
  .ra-fab .menu .home i{font:500 10.5px var(--mono,monospace);font-style:normal;color:var(--muted,#6b767d);margin-right:4px}
  .ra-fab .menu .tip{font-size:11px;color:var(--muted,#6b767d);padding:6px 10px 2px}
  .ra-fab.inline{position:relative;left:auto;top:auto;transform:none;z-index:60}.ra-fab.inline .menu{left:0;transform:none}
  @media (max-width:760px){.ra-fab:not(.inline){left:10px;transform:none}.ra-fab .menu{left:0;transform:none}.ra-bar{padding:6px 6px 0}.ra-bar .in{gap:8px;padding-left:12px}.ra-brand{font-size:14px}}
  html[data-embed] #themeBtn{display:none}
  html[data-i18n=pending] body{visibility:hidden}
  html[data-ra-font]{--body:var(--ra-font)!important;--display:var(--ra-font)!important}
  html[data-ra-font] body,html[data-ra-font] body :is(p,li,td,th,h1,h2,h3,h4,span,a,button,input,select,label,div,figcaption,small,b,strong,em):not(.mono,.mono *,code,pre,.n){font-family:var(--ra-font)}
  @media (prefers-reduced-motion:reduce){.ra-pill,.ra-sch li{transition:none!important}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const here = location.pathname.replace(/index\.html$/, "");
  const isCur = p => { const a = document.createElement("a"); a.href = R(p || "./"); const ap = a.pathname.replace(/index\.html$/, ""); return p ? here.startsWith(ap) : here === ap; };
  const curSchool = () => SCHOOLS.find(s => s[4] && isCur(s[4]));

  function pills() {
    return ordered(NAV, "nav").map(([k, no, nm, p]) => k === "schools"
      ? `<button type="button" class="ra-pill" data-key="${k}" aria-haspopup="true" aria-expanded="false"${isCur(p) || curSchool() ? ' aria-current="page"' : ""}><i>${no}</i>${isEnglish() ? englishNav[k] : nm}<span class="car">▾</span></button>`
      : `<a class="ra-pill" data-key="${k}" href="${R(p)}"${isCur(p) ? ' aria-current="page"' : ""}><i>${no}</i>${isEnglish() ? englishNav[k] : nm}</a>`).join("");
  }
  function schoolItems() {
    const cs = curSchool();
    return ordered(SCHOOLS, "schools").map(([k, zh, en, cc, p]) => `<li data-key="${k}"${cs && cs[0] === k ? ' aria-current="page"' : ""}><span class="fl ${cc}">${FLAG[cc]}</span>
      <span class="nm">${p ? `<a href="${R(p)}">${isEnglish() ? en : zh}</a>` : `<a href="${R("schools/#" + k)}">${isEnglish() ? en : zh}</a>`}<small>${isEnglish() ? cc : en}</small></span>
      <span class="st${p ? " on" : ""}">${p ? (isEnglish() ? "Open" : "已上线") : (isEnglish() ? "Pending" : "建设中")}</span><span class="grip" aria-hidden="true">⋮⋮</span></li>`).join("");
  }
  function schoolPanel() {
    const pop = document.createElement("div"); pop.className = "ra-pop ra-glass"; pop.hidden = true;
    function paint() {
      const en = isEnglish(), previous = pop.querySelector("input")?.value || "";
      const find = en ? "Search school names or acronyms" : "搜索中英文校名、简称或旧名";
      pop.innerHTML = `<div class="ra-pick-top"><div class="hd"><b>${en ? "Schools" : "选择学校"}</b><a href="${R("canada/")}">${en ? "Canada map & directory" : "加拿大全国地图与目录"} →</a></div>
        <input class="ra-sch-search" type="search" aria-label="${find}" placeholder="${find}" autocomplete="off"></div>
        <ul class="ra-sch">${schoolItems()}</ul><div class="ra-none" hidden>${en ? "No match" : "没有匹配的学校"}</div>
        <div class="ft"><a href="${R("schools/")}">${en ? "All schools" : "全部学校"} →</a><button type="button" data-reset>${en ? "Reset order" : "恢复默认顺序"}</button></div>`;
      pop.querySelector("[data-reset]").onclick = e => { e.stopPropagation(); reset("schools"); };
      const input = pop.querySelector("input");
      input.oninput = () => {
        const q = compact(input.value);
        for (const li of pop.querySelectorAll("li")) li.hidden = !terms.get(li.dataset.key).includes(q);
        pop.querySelector(".ra-none").hidden = !!pop.querySelector("li:not([hidden])");
        pop.scrollTop = 0;
      };
      input.value = previous;
      if (previous) input.oninput();
    }
    paint();
    sortable(pop, ".ra-sch li:not([hidden])", keys => {
      const visible = new Set(keys);
      let i = 0;
      save("schools", ordered(SCHOOLS, "schools").map(([k]) => visible.has(k) ? keys[i++] : k));
    });
    pop.addEventListener("click", e => {
      if (e.target.closest("a, button, input")) return;
      const li = e.target.closest(".ra-sch li"); if (li) { const a = li.querySelector("a"); a && (location.href = a.href); }
    });
    pop.addEventListener("keydown", e => {
      if (e.key === "Enter" && e.target.matches("input")) pop.querySelector("li:not([hidden]) a")?.click();
    });
    addEventListener("ra-order", e => { if (e.detail.list === "schools" && !dragging) paint(); });
    return pop;
  }
  function wireLinks(box, pop, mode) {
    sortable(box, ".ra-pill", keys => save("nav", keys));
    const btn = () => box.querySelector('[data-key="schools"]');
    const open = v => {
      const b = btn(), firstOpen = v && pop.hidden;
      pop.hidden = !v; b && b.setAttribute("aria-expanded", v);
      if (v && mode === "bar") {
        const r = b.getBoundingClientRect(), w = pop.offsetWidth;
        pop.style.top = (r.bottom + 10) + "px"; pop.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left - 10)) + "px";
      }
      if (v && mode === "menu") b.after(pop);
      if (firstOpen && matchMedia("(pointer:fine)").matches) pop.querySelector("input")?.focus({preventScroll:true});
    };
    box.addEventListener("click", e => { const b = e.target.closest('[data-key="schools"]'); if (b) { e.stopPropagation(); open(pop.hidden); } });
    if (mode === "bar") {
      document.addEventListener("click", e => { if (!pop.contains(e.target)) open(false); });
      addEventListener("resize", () => open(false)); addEventListener("scroll", () => { if (!pop.hidden) open(true); }, { passive: true });
      addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden) { open(false); btn()?.focus(); } });
    }
    addEventListener("ra-order", e => {
      if (e.detail.list !== "nav" || dragging) return;
      const wasOpen = !pop.hidden; box.innerHTML = pills(); if (mode === "menu" && wasOpen) open(true);
    });
  }
  function themeBtn() {
    const b = document.createElement("button"); b.className = "ra-theme"; b.setAttribute("aria-label", "切换深浅色");
    const cur = () => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const paint = () => b.textContent = cur() === "dark" ? "浅" : "深";
    b.onclick = () => { const t = cur() === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = t; try { localStorage.setItem("ra-theme", t); } catch (e) {} paint(); };
    paint(); return b;
  }
  // Embedded in a host site's frame (MolAstria's /research-atlas/). The host owns light/dark, the language and the
  // typeface. It passes them in the first address (?embed=1&lang=…&theme=…&font=…, kept for the tab in sessionStorage
  // so links inside the frame keep them) and later as postMessage {type:"ra-host", …}; reading the parent directly
  // would fail in the desktop app, where the host page and this copy have different origins.
  const H = document.documentElement;
  const host = (() => {
    if (window.parent === window) return null;
    let s = null;
    try {
      const q = new URLSearchParams(location.search);
      if (q.get("embed") === "1") { s = { lang: q.get("lang") || "", theme: q.get("theme") || "", font: q.get("font") || "" }; sessionStorage.setItem("ra-host", JSON.stringify(s)); }
      else s = JSON.parse(sessionStorage.getItem("ra-host") || "null");
    } catch (e) {}
    if (!s) try { const d = window.parent.document; if (d.body.dataset.section) s = { lang: d.documentElement.lang === "en" ? "en" : "", theme: d.documentElement.dataset.theme || "", font: d.documentElement.dataset.font || "" }; } catch (e) {}
    return s;
  })();
  const embedded = !!host;
  const FONTS = { system: 'system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif', serif: '"Songti SC","Noto Serif SC","Source Han Serif SC",STSong,SimSun,Georgia,serif', kai: '"Kaiti SC",STKaiti,KaiTi,"Kaiti TC",serif' };
  function applyHost(s) {
    if (s.theme === "dark" || s.theme === "light") H.dataset.theme = s.theme; else delete H.dataset.theme;
    const f = FONTS[s.font];
    if (f) { H.dataset.raFont = s.font; H.style.setProperty("--ra-font", f); } else { delete H.dataset.raFont; H.style.removeProperty("--ra-font"); }
  }
  // English: the host's i18n.js translates this page with the atlas dictionary (assets/i18n-en.js), the same
  // runtime every MolAstria page uses. Both sit next to this copy on the host, so the paths are relative to nav.js.
  function english() {
    H.lang = "en"; H.dataset.i18n = "pending";
    setTimeout(() => { delete H.dataset.i18n; }, 3000);
    document.addEventListener("chemhub:i18n", () => { delete H.dataset.i18n; }, { once: true });
    const base = me ? me.src : location.href;
    const add = (src, next) => { const s = document.createElement("script"); s.src = new URL(src, base).href; s.onload = next; s.onerror = () => { delete H.dataset.i18n; }; document.head.appendChild(s); };
    add("i18n-en.js", () => add("../../../i18n.js"));
  }
  if (embedded) {
    H.dataset.embed = "1";
    applyHost(host);
    if (host.lang === "en") english();
    addEventListener("message", e => {
      const d = e.data;
      if (e.source !== window.parent || !d || d.type !== "ra-host") return;
      const next = { lang: d.lang || "", theme: d.theme || "", font: d.font || "" };
      try { sessionStorage.setItem("ra-host", JSON.stringify(next)); } catch (err) {}
      applyHost(next);
      if ((next.lang === "en") !== (H.lang === "en")) location.reload();
    });
  } else try { const t = localStorage.getItem("ra-theme"); if (t) H.dataset.theme = t; } catch (e) {}
  if (!embedded && new URLSearchParams(location.search).get("lang") === "en" && location.pathname.includes("/canada/")) H.lang = "en";
  function mount() {
    const pop = schoolPanel();
    if (document.body.dataset.nav === "bar") {
      const bar = document.createElement("nav"); bar.className = "ra-bar"; bar.setAttribute("aria-label", "站点导航");
      bar.innerHTML = `<div class="in ra-glass"><a class="ra-brand" href="${R("./")}">${isEnglish() ? "Research Atlas" : "中美加<span>·</span>研究图谱"}</a><div class="ra-links">${pills()}</div></div>`;
      if (!embedded) bar.querySelector(".in").appendChild(themeBtn());
      document.body.prepend(bar); document.body.appendChild(pop);
      wireLinks(bar.querySelector(".ra-links"), pop, "bar");
    } else {
      const f = document.createElement("div"); f.className = "ra-fab";
      f.innerHTML = `<button class="ra-glass" aria-expanded="false" aria-haspopup="true">☰ 研究图谱 · 导航</button><div class="menu ra-glass" hidden>
        <a class="home" href="${R("./")}"><i>00</i>首页</a><div class="ra-links">${pills()}</div><div class="tip">按住拖动可调整顺序</div></div>`;
      const b = f.querySelector("button"), m = f.querySelector(".menu");
      b.onclick = e => { e.stopPropagation(); m.hidden = !m.hidden; b.setAttribute("aria-expanded", !m.hidden); };
      m.addEventListener("click", e => { if (!e.target.closest("a")) e.stopPropagation(); });
      pop.addEventListener("click", e => { if (!e.target.closest("a")) e.stopPropagation(); });
      document.addEventListener("click", () => { m.hidden = true; b.setAttribute("aria-expanded", "false"); });
      const hd = document.body.dataset.nav === "inline" && document.querySelector("header");
      if (hd) { f.classList.add("inline"); b.textContent = "☰ 研究图谱"; hd.prepend(f); } else document.body.appendChild(f);
      wireLinks(m.querySelector(".ra-links"), pop, "menu");
    }
  }
  window.RA_NAV = { NAV, SCHOOLS, FLAG, R, ordered, save, reset, sortable, isCur };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", mount) : mount();
})();
