// Level data reconstructed from the original Bobby Carrot levels: the same
// hedge layout, carrot / trap / exit / start positions and order. All artwork
// is drawn procedurally by render.js, nothing is ripped from the reference
// build. Legend:
//   #  hedge / wall        .  grass floor      C  carrot
//   E  exit (opens when every carrot is collected)
//   P  player start        S  spike            I  ice
//   t  trap slab (safe the first time, becomes spikes afterwards)
//   r l u d  conveyor belt pushing right / left / up / down
//   ^ > v <  one-way gate
// Mechanic objects that are not plain terrain live in the optional objects
// list: convBtn, rotBtn, rot2, rot4, key, lock.
// Every row of a level must have the exact same width.

module.exports = [
  {
    name: '草地小径',
    map: [
      '...###...',
      '.##...##.',
      '#...E...#',
      '#.#####.#',
      '#.#CCC#.#',
      '#.#CCC#.#',
      '#.#CCC#.#',
      '#.##.##.#',
      '#.......#',
      '#...P...#',
      '.##...##.',
      '...###...'
    ]
  },

  {
    name: '石板陷阱',
    map: [
      '....###....',
      '...#...#...',
      '.###.E.###.',
      '#.........#',
      '#.###t###.#',
      '#.#CCCCC#.#',
      '#.#C.C.C#.#',
      '#.#CCCCC#.#',
      '#.###t###.#',
      '#.........#',
      '.###...###.',
      '...#.P.#...',
      '...#...#...',
      '....###....'
    ]
  },

  {
    name: '连环陷阱',
    map: [
      '....#....',
      '...#.#...',
      '.##.E.##.',
      '#.......#',
      '.###.###.',
      '.#CCtCC#.',
      '.#CCtCC#.',
      '.#CCtCC#.',
      '..##.##..',
      '...#.#...',
      '..#...#..',
      '..#.P.#..',
      '..#...#..',
      '...###...'
    ]
  },

  {
    name: '胡萝卜花园',
    map: [
      '...#.........',
      '..#.####.###.',
      '..#.#CCC#CCC#',
      '..#.tCCCtCCC#',
      '..#.#CCC#CCC#',
      '.##.####.#t#.',
      '#...#CCC#CCC#',
      '#.P.tCECtCCC#',
      '#...#CCC#CCC#',
      '.##.####.###.',
      '...#.........'
    ]
  },

  {
    name: '花园迷宫',
    map: [
      '.......#.......',
      '......#.#......',
      '.#####.E.#####.',
      '#t...........t#',
      '#C#####t#####C#',
      '#C#..##C##..#C#',
      '#C###CCtCC###C#',
      '#t...CC#CC...t#',
      '.####CCtCC####.',
      '.....##.##.....',
      '......#.#......',
      '.....#...#.....',
      '.....#.P.#.....',
      '.....#...#.....',
      '......###......'
    ]
  },

  {
    name: '陷阱回廊',
    map: [
      '.######...#..',
      '#C..t...E.#..',
      '#.#####...#..',
      '#t#.####t####',
      '#.##CC.....CC',
      '#C..CC.###.CC',
      '.###CC.....CC',
      '....##t###t##',
      '.....#CtttC#.',
      '###..#t###t#.',
      '...##..CCC..#',
      '.P.....CtC..#',
      '...##..CCC..#'
    ]
  },

  {
    name: '石板迷阵',
    map: [
      'CCC##CCC##CCC',
      'CC.tt.C.tt.CC',
      'C..##...##..C',
      '#t#..#t#..#t#',
      '#t#..#t#..#t#',
      'C..##...##..C',
      'CC.tt.E.tt.CC',
      'C..##...##..C',
      '#t#..#t#..#t#',
      '#t#..#t#..#t#',
      '...##...##..C',
      '.P.tt.C.tt.CC',
      '...##CCC##CCC'
    ]
  },

  {
    name: '传送初探',
    map: [
      '...##..#####',
      '.E.rr..tCtCt',
      '...##..#tC#C',
      '...##..#CtCt',
      '.P.ll..ttCt#',
      '...##..##tC#'
    ]
  },

  {
    name: '草原履带',
    map: [
      '................',
      '...###...###....',
      '..#CCC#.#CCC#...',
      '..#CPCrrrCCC#...',
      '..#CCC#.#CCC#...',
      '...#d#...#.#....',
      '...#d#...#.#....',
      '..#...###CCC#...',
      '..#.E.tCtCCC#...',
      '..#...###CCC#...',
      '...###...###....',
      '................',
      '................',
      '................',
      '................',
      '................'
    ]
  },

  {
    name: '窄巷机关',
    map: [
      '#..E..#',
      '#.....#',
      '#t#t#t#',
      'CC#.#CC',
      'CC#d#CC',
      'CC#C#CC',
      't##t##t',
      '.......',
      '###u###',
      '..#u#..',
      '.#...#.',
      '.#.P.#.',
      '.#CCC#.'
    ]
  },

  {
    name: '带刺履带',
    map: [
      '..#CC.E.CC#..',
      '######.######',
      't...........t',
      'C###t#t#t###C',
      'ClllC#C#ClllC',
      'C#####t#####C',
      't...........t',
      '####.....####',
      '....##u##....',
      '.....#u#.....',
      '....#...#....',
      '....#.P.#....',
      '....#CCC#....'
    ]
  },

  {
    name: '双带迷城',
    map: [
      '................',
      '........###.....',
      '..##...#CCC###..',
      '.#..#.##CCC...#.',
      '.#.tll..CCC##.#.',
      '.#..#.u##d#.#.#.',
      '.#..#.u##d#.#.#.',
      '#..trr.tCCC##tt#',
      '#P..#.##CCC##tE#',
      '#..tll.tCCC##tt#',
      '.#..#.#####.#.#.',
      '.#..#.#####.#.#.',
      '.#.trrt.CCC##.#.',
      '.#..#.#.CCC...#.',
      '..##..#.CCC###..',
      '.......####.....'
    ]
  },

  {
    name: '旋转石门',
    map: [
      '....#.CCC.#',
      '....#.###.#',
      '###.#.#.#.#',
      '...##.##...',
      '.P.tC.Ct.E.',
      '...##.##...',
      '#.#.#.#.###',
      '#.###.#....',
      '#.CCC.#....'
    ],
    objects: [
      { t: 'rot2', x: 5, y: 4, state: 'Y' }
    ]
  },

  {
    name: '十字石阵',
    map: [
      '....#tCCCt#',
      '....#.###.#',
      '.####.###.#',
      '#.CCC.CCC.#',
      '#.###.###.#',
      '#.#.#.#.#.#',
      '...##.##...',
      '.P.tC.Ct.E.',
      '...##.##...',
      '#.#.#.#.#.#',
      '#.###.###.#',
      '#.CCC.CCC.#'
    ],
    objects: [
      { t: 'rot2', x: 5, y: 7, state: 'Y' },
      { t: 'rot4', x: 5, y: 3, state: '2' },
      { t: 'rot4', x: 5, y: 11, state: '4' }
    ]
  },

  {
    name: '石与带',
    map: [
      '....#...##CCC',
      '###.#.....CCC',
      '...##.#.##CCC',
      '.P....#.###d#',
      '...####......',
      '#####.#...#..',
      '.#...##...C..',
      '.#.E......#..',
      '.#...##......'
    ],
    objects: [
      { t: 'rot2', x: 11, y: 5, state: 'Y' },
      { t: 'rot2', x: 11, y: 7, state: 'Y' },
      { t: 'rot2', x: 9, y: 5, state: 'Y' },
      { t: 'rot2', x: 9, y: 7, state: 'Y' },
      { t: 'rot4', x: 5, y: 3, state: '2' },
      { t: 'rot4', x: 7, y: 1, state: '2' },
      { t: 'rot4', x: 11, y: 6, state: '4' },
      { t: 'rot4', x: 9, y: 6, state: '4' }
    ]
  },

  {
    name: '逆转开关',
    map: [
      '.......####.##',
      '.######.......',
      '#CCC..#.......',
      '#CCC.##.###d##',
      '#CCC.ll.tl...#',
      '#....##u#CCCC#',
      '##.##.#u#CCCC#',
      '.....##u#CCCC#',
      '.P...ll.#....#',
      '.....##.#####.',
      '#.E.#..#......'
    ],
    objects: [
      { t: 'convBtn', x: 7, y: 9, on: false },
      { t: 'convBtn', x: 9, y: 8, on: true },
      { t: 'convBtn', x: 5, y: 2, on: true },
      { t: 'convBtn', x: 11, y: 0, on: false },
      { t: 'convBtn', x: 10, y: 4, on: false },
      { t: 'rotBtn', x: 3, y: 8, on: true },
      { t: 'rot2', x: 2, y: 6, state: 'X' }
    ]
  },

  {
    name: '旋转工厂',
    map: [
      '...#CCC#....',
      '...#C.C#....',
      '...#...#....',
      '###.#.#..###',
      'CC.#...##.CC',
      'C....P.t...C',
      'CC.#...##.CC',
      '##t##.###t##',
      '...l.t.l...#',
      '...#CCC#.E.#',
      '...#CCC#...#'
    ],
    objects: [
      { t: 'convBtn', x: 1, y: 9, on: true },
      { t: 'rotBtn', x: 9, y: 5, on: true },
      { t: 'rotBtn', x: 2, y: 5, on: false },
      { t: 'rotBtn', x: 5, y: 2, on: true },
      { t: 'rot2', x: 5, y: 3, state: 'Y' },
      { t: 'rot2', x: 5, y: 7, state: 'Y' },
      { t: 'rot2', x: 8, y: 5, state: 'X' },
      { t: 'rot2', x: 3, y: 5, state: 'X' }
    ]
  },

  {
    name: '三色钥匙',
    map: [
      '...####...####',
      '..#CCC.....CCC',
      '..#CCC##.##CCC',
      '...#####.#####',
      '####..........',
      '.........#....',
      '#........#....',
      '#CCC..........',
      '#CCC#.........',
      '.#.#.#########',
      '#...##...##...',
      '#.P.##....E#..',
      '#........##...'
    ],
    objects: [
      { t: 'rotBtn', x: 3, y: 5, on: false },
      { t: 'rotBtn', x: 2, y: 5, on: true },
      { t: 'rotBtn', x: 8, y: 3, on: false },
      { t: 'rot2', x: 11, y: 7, state: 'X' },
      { t: 'rot2', x: 10, y: 7, state: 'X' },
      { t: 'rot2', x: 9, y: 7, state: 'X' },
      { t: 'rot2', x: 8, y: 7, state: 'X' },
      { t: 'rot2', x: 7, y: 7, state: 'X' },
      { t: 'rot2', x: 9, y: 11, state: 'X' },
      { t: 'rot2', x: 7, y: 5, state: 'X' },
      { t: 'rot2', x: 11, y: 5, state: 'X' },
      { t: 'rot2', x: 6, y: 6, state: 'Y' },
      { t: 'rot2', x: 10, y: 6, state: 'Y' },
      { t: 'rot2', x: 12, y: 6, state: 'Y' },
      { t: 'rot4', x: 6, y: 5, state: '1' },
      { t: 'rot4', x: 10, y: 5, state: '1' },
      { t: 'rot4', x: 12, y: 5, state: '2' },
      { t: 'rot4', x: 8, y: 5, state: '2' },
      { t: 'rot4', x: 8, y: 6, state: '3' },
      { t: 'rot4', x: 6, y: 7, state: '4' },
      { t: 'rot4', x: 12, y: 7, state: '3' },
      { t: 'key', x: 7, y: 11, color: 'Yellow' },
      { t: 'key', x: 11, y: 6, color: 'Red' },
      { t: 'key', x: 7, y: 6, color: 'Silver' },
      { t: 'lock', x: 2, y: 9, color: 'Yellow' },
      { t: 'lock', x: 6, y: 1, color: 'Red' },
      { t: 'lock', x: 10, y: 1, color: 'Silver' }
    ]
  },

  {
    name: '石阵深处',
    map: [
      '........#....',
      '........#....',
      '........#.CC.',
      '.########....',
      '#tCtCt..####.',
      '#.#.#.#.####.',
      'P.CtCt.......',
      '#.#.#.#.##.##',
      '#tCtCt..##...',
      '.#######.#.E.',
      '.........#...'
    ],
    objects: [
      { t: 'rotBtn', x: 10, y: 1, on: true },
      { t: 'rotBtn', x: 11, y: 1, on: false },
      { t: 'rot2', x: 1, y: 5, state: 'Y' },
      { t: 'rot2', x: 1, y: 7, state: 'Y' },
      { t: 'rot2', x: 7, y: 5, state: 'Y' },
      { t: 'rot2', x: 7, y: 6, state: 'Y' },
      { t: 'rot2', x: 7, y: 7, state: 'Y' },
      { t: 'rot2', x: 9, y: 1, state: 'Y' },
      { t: 'rot2', x: 9, y: 2, state: 'Y' },
      { t: 'rot2', x: 12, y: 1, state: 'Y' },
      { t: 'rot2', x: 12, y: 2, state: 'Y' },
      { t: 'rot2', x: 12, y: 3, state: 'Y' },
      { t: 'rot2', x: 12, y: 4, state: 'Y' },
      { t: 'rot2', x: 12, y: 5, state: 'Y' },
      { t: 'rot2', x: 11, y: 0, state: 'X' },
      { t: 'rot2', x: 10, y: 0, state: 'X' },
      { t: 'rot2', x: 10, y: 3, state: 'X' },
      { t: 'rot4', x: 9, y: 0, state: '1' },
      { t: 'rot4', x: 9, y: 3, state: '4' },
      { t: 'rot4', x: 11, y: 3, state: '3' },
      { t: 'rot4', x: 12, y: 6, state: '3' },
      { t: 'rot4', x: 7, y: 8, state: '3' },
      { t: 'rot4', x: 12, y: 0, state: '2' },
      { t: 'rot4', x: 7, y: 4, state: '2' }
    ]
  },

  {
    name: '钥匙与陷阱',
    map: [
      'tCCtCCt',
      'C##.##C',
      'C##.##.',
      'tCC....',
      'C##.##C',
      'C##.##C',
      '.CCtCCt',
      'C##.##C',
      'C##.##C',
      't..P..t',
      '###.###',
      '..#E#..'
    ],
    objects: [
      { t: 'key', x: 0, y: 6, color: 'Red' },
      { t: 'key', x: 6, y: 2, color: 'Silver' },
      { t: 'lock', x: 3, y: 3, color: 'Silver' },
      { t: 'lock', x: 6, y: 3, color: 'Red' }
    ]
  },

  {
    name: '组合机关',
    map: [
      '..........tttt',
      '..........#d#C',
      '..........#C#C',
      '..#C#.#.#.#C#C',
      '..#C#C#C#.#C#C',
      '..#C#C#C#.#C#u',
      '..#ClClC#.tttt',
      '..#######.tttt',
      '..........####',
      'P...........E.'
    ],
    objects: [
      { t: 'convBtn', x: 5, y: 8, on: true },
      { t: 'convBtn', x: 7, y: 3, on: false },
      { t: 'rotBtn', x: 5, y: 3, on: true },
      { t: 'rot2', x: 2, y: 2, state: 'X' },
      { t: 'rot2', x: 3, y: 2, state: 'X' },
      { t: 'rot2', x: 8, y: 2, state: 'X' },
      { t: 'rot2', x: 7, y: 2, state: 'X' },
      { t: 'rot2', x: 6, y: 2, state: 'X' },
      { t: 'rot2', x: 5, y: 2, state: 'X' },
      { t: 'rot2', x: 4, y: 2, state: 'X' },
      { t: 'rot2', x: 10, y: 9, state: 'X' }
    ]
  },

  {
    name: '双向迷宫',
    map: [
      '..#E...#......',
      '...##..#......',
      '....#..#...###',
      '....#.C#..#CCC',
      '....#.t#..#C.C',
      '....#.u#..#CCC',
      '.####t.#####d#',
      '#tCCC........C',
      'C.......P.####',
      '#.tCt......C..',
      '.######.#.####',
      '......#C#C#...',
      '......#.#.#...'
    ],
    objects: [
      { t: 'convBtn', x: 12, y: 4, on: false },
      { t: 'convBtn', x: 5, y: 5, on: true },
      { t: 'rotBtn', x: 12, y: 7, on: true },
      { t: 'rotBtn', x: 12, y: 9, on: false },
      { t: 'rotBtn', x: 9, y: 12, on: false },
      { t: 'rotBtn', x: 7, y: 12, on: true },
      { t: 'rot2', x: 9, y: 10, state: 'Y' },
      { t: 'rot2', x: 7, y: 10, state: 'Y' },
      { t: 'rot2', x: 5, y: 3, state: 'Y' },
      { t: 'rot2', x: 5, y: 4, state: 'Y' },
      { t: 'rot2', x: 10, y: 9, state: 'X' },
      { t: 'rot2', x: 10, y: 7, state: 'X' },
      { t: 'rot2', x: 4, y: 8, state: 'X' },
      { t: 'rot2', x: 3, y: 8, state: 'X' },
      { t: 'rot2', x: 2, y: 8, state: 'X' },
      { t: 'rot4', x: 1, y: 8, state: '1' },
      { t: 'rot4', x: 5, y: 2, state: '1' },
      { t: 'rot4', x: 6, y: 2, state: '2' },
      { t: 'key', x: 13, y: 9, color: 'Red' },
      { t: 'lock', x: 11, y: 7, color: 'Red' }
    ]
  },

  {
    name: '旋石回廊',
    map: [
      '.####.....CCCC',
      '#.........CCCC',
      '#.###.....CCCC',
      '#.########....',
      '#.............',
      '#.....#####u##',
      '.......#......',
      '#.....##.CCCC.',
      '#t.C.t##.CCCC.',
      '#....C##.CCCC.',
      '#Et#CC##.CCCC.',
      '#P.###.#......'
    ],
    objects: [
      { t: 'convBtn', x: 3, y: 4, on: true },
      { t: 'convBtn', x: 4, y: 4, on: false },
      { t: 'convBtn', x: 11, y: 11, on: false },
      { t: 'rotBtn', x: 0, y: 6, on: false },
      { t: 'rotBtn', x: 6, y: 6, on: true },
      { t: 'rotBtn', x: 7, y: 4, on: true },
      { t: 'rotBtn', x: 1, y: 2, on: false },
      { t: 'rot2', x: 4, y: 1, state: 'Y' },
      { t: 'rot2', x: 1, y: 3, state: 'Y' },
      { t: 'rot2', x: 2, y: 8, state: 'Y' },
      { t: 'rot2', x: 3, y: 7, state: 'Y' },
      { t: 'rot2', x: 4, y: 8, state: 'Y' },
      { t: 'rot2', x: 3, y: 9, state: 'Y' },
      { t: 'rot2', x: 6, y: 4, state: 'Y' },
      { t: 'rot2', x: 9, y: 4, state: 'Y' },
      { t: 'rot4', x: 2, y: 7, state: '1' },
      { t: 'rot4', x: 4, y: 7, state: '2' },
      { t: 'rot4', x: 4, y: 9, state: '3' },
      { t: 'rot4', x: 2, y: 9, state: '4' }
    ]
  },

  {
    name: '机关密布',
    map: [
      '#.tCt.#..###.#',
      '#t.#.t###...CC',
      'EtCCCt......CC',
      '#t.#.t##....##',
      '#.tCt.##t..t#.',
      '.######.CtC.#.',
      '......#.#.#d#.',
      '......#.#P#d#.',
      '......#.###.#.',
      '......#.....#.'
    ],
    objects: [
      { t: 'rotBtn', x: 7, y: 2, on: false },
      { t: 'rotBtn', x: 8, y: 3, on: true },
      { t: 'rotBtn', x: 10, y: 3, on: true },
      { t: 'rotBtn', x: 11, y: 3, on: true },
      { t: 'rotBtn', x: 12, y: 0, on: false },
      { t: 'rot2', x: 11, y: 2, state: 'Y' },
      { t: 'rot2', x: 9, y: 3, state: 'X' },
      { t: 'rot2', x: 10, y: 4, state: 'X' },
      { t: 'rot2', x: 10, y: 2, state: 'Y' },
      { t: 'rot4', x: 1, y: 0, state: '1' },
      { t: 'rot4', x: 5, y: 0, state: '2' },
      { t: 'rot4', x: 2, y: 1, state: '1' },
      { t: 'rot4', x: 4, y: 1, state: '1' },
      { t: 'rot4', x: 5, y: 4, state: '3' },
      { t: 'rot4', x: 4, y: 3, state: '3' },
      { t: 'rot4', x: 2, y: 3, state: '3' },
      { t: 'rot4', x: 1, y: 4, state: '4' },
      { t: 'rot4', x: 9, y: 4, state: '1' },
      { t: 'rot4', x: 9, y: 2, state: '4' }
    ]
  },

  {
    name: '终局机关',
    map: [
      '..##C##......',
      '.#tC.Ct###...',
      '##C###C#..#..',
      'C#C#C#C#..###',
      '.#.l.l.#.C..C',
      '.###.###.###u',
      '.##...##.###u',
      'P.......E....',
      '.###.#.##.###',
      '.....#.##t#..',
      '.#####.##t#..',
      '...C#CC##.#..',
      '.####CC##C#..',
      '...C#CC..C#..'
    ],
    objects: [
      { t: 'convBtn', x: 6, y: 10, on: false },
      { t: 'convBtn', x: 11, y: 4, on: true },
      { t: 'convBtn', x: 4, y: 9, on: true },
      { t: 'rotBtn', x: 7, y: 13, on: true },
      { t: 'rotBtn', x: 2, y: 13, on: false },
      { t: 'rotBtn', x: 2, y: 11, on: true },
      { t: 'rotBtn', x: 0, y: 4, on: true },
      { t: 'rotBtn', x: 4, y: 4, on: true },
      { t: 'rot2', x: 1, y: 11, state: 'X' },
      { t: 'rot2', x: 1, y: 13, state: 'X' },
      { t: 'rot2', x: 6, y: 8, state: 'X' },
      { t: 'rot2', x: 10, y: 4, state: 'X' },
      { t: 'rot2', x: 8, y: 5, state: 'X' },
      { t: 'rot2', x: 0, y: 5, state: 'X' },
      { t: 'rot2', x: 9, y: 3, state: 'Y' },
      { t: 'rot2', x: 8, y: 3, state: 'Y' },
      { t: 'rot2', x: 8, y: 4, state: 'Y' },
      { t: 'rot2', x: 9, y: 8, state: 'Y' },
      { t: 'rot2', x: 4, y: 8, state: 'Y' },
      { t: 'rot2', x: 1, y: 9, state: 'Y' },
      { t: 'rot4', x: 9, y: 2, state: '2' },
      { t: 'rot4', x: 8, y: 2, state: '1' },
      { t: 'rot4', x: 4, y: 1, state: '3' },
      { t: 'rot4', x: 4, y: 6, state: '3' },
      { t: 'key', x: 3, y: 9, color: 'Yellow' },
      { t: 'key', x: 2, y: 4, color: 'Silver' },
      { t: 'lock', x: 6, y: 4, color: 'Yellow' },
      { t: 'lock', x: 10, y: 7, color: 'Silver' }
    ]
  },

  {
    name: '胡萝卜田',
    map: [
      '......P.......',
      'C#C#C#C#C#C#C#',
      'C#C#C#C#C#C#C#',
      'C#C#.#C#t#C#t#',
      't#C#C#C#C#C#t#',
      'C#C#C#.#t#C#C#',
      'C#.#CtC#.#C#.#',
      'C#C#C#C#Ct.tC#',
      't#Ct.#t#C#C#C#',
      'CtC#C#t#C#C#C#',
      'C#.#C#C#C#.#C#',
      'C#C#C#C#C#C#C#',
      'E#C#CtC#C#..C#'
    ],
    objects: [
      { t: 'rotBtn', x: 10, y: 10, on: true },
      { t: 'rotBtn', x: 2, y: 6, on: false },
      { t: 'rot2', x: 6, y: 5, state: 'X' },
      { t: 'rot2', x: 10, y: 7, state: 'Y' },
      { t: 'rot4', x: 4, y: 8, state: '1' },
      { t: 'rot4', x: 10, y: 12, state: '4' },
      { t: 'key', x: 4, y: 3, color: 'Silver' },
      { t: 'key', x: 8, y: 6, color: 'Yellow' },
      { t: 'lock', x: 2, y: 10, color: 'Yellow' },
      { t: 'lock', x: 12, y: 6, color: 'Silver' }
    ]
  },

  {
    name: '无墙之地',
    map: [
      '................',
      '................',
      '...........P....',
      '..........C.t...',
      '..........t.C...',
      '.............C..',
      '................',
      '................',
      '................',
      '........CCCC....',
      '....t...........',
      '................',
      '.E.tt..C........',
      '................',
      '................',
      '................'
    ],
    objects: [
      { t: 'rotBtn', x: 9, y: 12, on: true },
      { t: 'rotBtn', x: 8, y: 12, on: false },
      { t: 'rotBtn', x: 6, y: 8, on: false },
      { t: 'rotBtn', x: 4, y: 8, on: true },
      { t: 'rot2', x: 11, y: 3, state: 'X' },
      { t: 'rot2', x: 11, y: 4, state: 'X' },
      { t: 'rot2', x: 11, y: 7, state: 'X' },
      { t: 'rot2', x: 10, y: 7, state: 'X' },
      { t: 'rot2', x: 12, y: 6, state: 'Y' },
      { t: 'rot2', x: 6, y: 11, state: 'Y' },
      { t: 'rot2', x: 6, y: 13, state: 'Y' },
      { t: 'rot2', x: 5, y: 11, state: 'Y' },
      { t: 'rot2', x: 5, y: 10, state: 'X' },
      { t: 'rot2', x: 4, y: 13, state: 'X' },
      { t: 'rot2', x: 3, y: 13, state: 'X' },
      { t: 'rot4', x: 11, y: 5, state: '4' },
      { t: 'rot4', x: 12, y: 5, state: '3' },
      { t: 'rot4', x: 12, y: 7, state: '3' },
      { t: 'rot4', x: 6, y: 12, state: '3' },
      { t: 'rot4', x: 5, y: 12, state: '3' },
      { t: 'rot4', x: 6, y: 14, state: '3' },
      { t: 'rot4', x: 5, y: 14, state: '4' },
      { t: 'rot4', x: 6, y: 10, state: '2' },
      { t: 'rot4', x: 5, y: 13, state: '2' }
    ]
  },

  {
    name: '传送草原',
    map: [
      '................',
      '................',
      '................',
      '................',
      '................',
      '....C..t...t..C.',
      '................',
      '........CCC.....',
      '.....rt.CCC.tl..',
      '.t......CCC.....',
      '.C..............',
      '.t...CCC.E.CCC..',
      '................',
      '....tCCt.P.tCCt.',
      '................',
      '................'
    ],
    objects: [
      { t: 'convBtn', x: 7, y: 8, on: true },
      { t: 'convBtn', x: 9, y: 5, on: false },
      { t: 'convBtn', x: 11, y: 8, on: false },
      { t: 'convBtn', x: 4, y: 9, on: true },
      { t: 'convBtn', x: 14, y: 9, on: true },
      { t: 'rot4', x: 4, y: 11, state: '1' },
      { t: 'rot4', x: 14, y: 11, state: '2' }
    ]
  },

  {
    name: '旋石广场',
    map: [
      '................',
      '................',
      '.........tCt....',
      '................',
      '.........C.C....',
      '..........E.....',
      '.C.t...t........',
      '...t...C........',
      '.C.t...tCtCt....',
      '..P....C.C......',
      '.C.t.tCtCt......',
      '...t.....C......',
      '.C.t.....t......',
      '................',
      '................',
      '................'
    ],
    objects: [
      { t: 'rotBtn', x: 1, y: 7, on: true },
      { t: 'rotBtn', x: 1, y: 11, on: false },
      { t: 'rot2', x: 10, y: 4, state: 'X' },
      { t: 'rot2', x: 2, y: 11, state: 'X' },
      { t: 'rot2', x: 2, y: 7, state: 'Y' },
      { t: 'rot4', x: 12, y: 4, state: '3' },
      { t: 'rot4', x: 8, y: 4, state: '4' },
      { t: 'rot4', x: 8, y: 9, state: '2' },
      { t: 'rot4', x: 2, y: 10, state: '4' },
      { t: 'rot4', x: 2, y: 12, state: '3' },
      { t: 'rot4', x: 2, y: 6, state: '1' },
      { t: 'rot4', x: 2, y: 8, state: '4' }
    ]
  },

  {
    name: '最后的考验',
    map: [
      '................',
      '................',
      '................',
      '................',
      '.............E..',
      '.......CC.......',
      '.......d........',
      '.......d....C...',
      '...C...P.....t..',
      '.C...C.......t..',
      '................',
      '........t.......',
      '................',
      '......ttCCCC....',
      '................',
      '................'
    ],
    objects: [
      { t: 'convBtn', x: 7, y: 11, on: true },
      { t: 'convBtn', x: 9, y: 6, on: false },
      { t: 'rotBtn', x: 3, y: 9, on: false },
      { t: 'rotBtn', x: 1, y: 7, on: true },
      { t: 'rot2', x: 1, y: 10, state: 'Y' },
      { t: 'rot2', x: 3, y: 10, state: 'Y' },
      { t: 'rot2', x: 13, y: 6, state: 'Y' },
      { t: 'rot4', x: 10, y: 8, state: '3' },
      { t: 'rot4', x: 5, y: 8, state: '1' },
      { t: 'rot4', x: 10, y: 7, state: '1' },
      { t: 'rot4', x: 9, y: 7, state: '2' },
      { t: 'key', x: 13, y: 10, color: 'Silver' },
      { t: 'lock', x: 1, y: 8, color: 'Silver' }
    ]
  }
];
