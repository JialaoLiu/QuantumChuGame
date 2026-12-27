// 页面上的顺序就是这里的顺序。加一个新项目，就在这里加一条，字段说明见 README.md。
// 单独开在另一个端口上的项目：用当前网站的地址，只换端口。
window.atPort = function (port) { return 'http://' + location.hostname + ':' + port + '/'; };
window.PROJECTS = [
  { id: 'stock', url: '/stock/', name: '模拟炒股',
    go: '开盘', tile: '#138a69' },
  { id: 'cinema', url: '/cinema/', name: '多人放映厅',
    go: '进场', tile: '#c42a3c', eyes: [[.3918,.4496,.0163],[.5505,.4495,.0164]] },
  { id: 'twinpeaks', url: atPort(8911), name: '3D影院',
    go: '入座', tile: '#8f1d2c' },
  { id: 'farms', url: atPort(8912), name: '像素农场',
    go: '开荒', tile: '#5a9c42', open: false },
  { id: 'monopoly2', url: '/monopoly2/', name: '环球地产棋',
    go: '开一局', tile: '#c8843f' },
  { id: 'foundry', url: '/foundry/', name: '雾都工坊',
    go: '开工', tile: '#a98a50', eyes: [[.3918,.4496,.0163],[.5505,.4495,.0164]] },
  { id: 'mindustry', url: '/mindustry/', name: '异星工厂',
    go: '登陆', tile: '#4d4a68' },
  { id: 'pixel', url: '/pixel/', name: '像素矿机',
    go: '开挖', tile: '#3c6a77', open: false },
  { id: 'pachinko', url: '/pachinko/', name: '最后一颗',
    go: '进店', tile: '#b3202c', open: false },
  { id: 'darkroom', url: '/darkroom/', name: '小黑屋',
    go: '生火', tile: '#7a3412', open: false },
  { id: 'spy', url: '/spy/', name: '间谍过家家',
    go: '混进去', tile: '#4657e0', open: false },
  { id: 'club', url: '/club/', name: '掀盖俱乐部',
    go: '入席', tile: '#17734f' },
  { id: 'pet', url: '/files/cyber_pet/index.html', name: '赛博拓麻歌子',
    go: '开养', tile: '#6b4ce6', open: false },
  { id: 'files', url: '/files/', name: '媒体文件库', split: true,
    go: '去找找', tile: '#2f8fba', eyes: [[.405,.345,.0245],[.595,.345,.0245]] }
];
