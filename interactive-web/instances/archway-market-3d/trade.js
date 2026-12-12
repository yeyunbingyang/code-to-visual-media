export const itemNames = ['铜叶', '空瓶', '月桂', '琥珀果'];

export const stalls = [
  { name: '玻璃瓶铺', note: '「用铜叶换一个空瓶吧。隔壁药师正等着装露水。」' },
  { name: '月桂草药铺', note: '「正缺一个空瓶。拿这枝月桂去红篷底下，果商会喜欢。」' },
  { name: '红篷果摊', note: '「这是今年最后一枚琥珀果。用你的月桂来换吧。」' },
];

export function createTrade() {
  let holding = 0;
  return {
    get holding() { return holding; },
    exchange(stall) {
      if (stall !== holding || holding === stalls.length) return false;
      holding += 1;
      return true;
    },
    reset() { holding = 0; },
  };
}
