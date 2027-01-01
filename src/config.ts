export const machines=['Шахта','Лесопилка','Плавильня','Дробилка','Пресс','Сборка','Покраска','Упаковка','Сортировщик','Робот','Склад','Отгрузка']
export const products=['Кристалл','Бревно','Слиток','Крошка','Лист','Доска','Шестерня','Балка','Ящик','Колесо','Тележка','Краска','Мебель','Игрушка','Корпус','Кабель','Плата','Мотор','Батарея','Робот','Машина','Самолёт','Ракета','Стекло','Линза','Камера','Дрон','Часы','Посылка','Спутник','Уголь','Алмаз']
export const recipes:{kind:number,needs:number[],time:number}[]=[
[0],[1],[2,0],[3,0],[4,2],[4,1],[4,3],[5,2,1],[7,5],[5,6,1],[5,9,5],[3,1],[6,5,11],[6,8,11],[5,4,5],[4,7],[5,15,4],[5,6,15],[7,2,3],[9,17,16],[9,14,9],[9,14,17],[9,21,18],[2,3],[4,23],[5,24,16],[9,25,17],[5,6,23],[7,13],[9,26,18],[3,5],[4,30],[8],[10],[11]
].map(([kind,...needs])=>({kind,needs,time:kind<2?2.4:kind===9?3:kind>=8?.35:1.55}))
export const ship=34
export const balance={step:1/30,belt:1.7,gap:.86,capacity:3,boost:1.45,upgradeDelay:1,grace:20,offline:14400,stageCost:80,income:1/60,reward:100,daily:200,calendar:[25,30,40,50,60,75,100],xp:30,stageMax:50,starTime:.7,continue:30}
export type Layout=[number,number][]
export type Level={title:string,n:number,layout:Layout,blocks:number[],orders:Record<number,number>,limit:number,budget:number,rate:number}
export function level(title:string,n:number,layout:Layout,orders:Record<number,number>,limit=0,budget=0,blocks:number[]=[],rate=0):Level{
 return {title,n,layout,orders,limit,budget,blocks,rate}
}
// Coordinates use decimal x,y. The final node is the dispatch depot.
export const levels=[
level('Первая смена',5,[[2,0],[42,ship]],{0:5}),
level('Горячий металл',5,[[3,0],[23,2],[21,ship]],{2:7}),
level('Под прессом',5,[[1,0],[31,2],[33,4],[13,ship]],{4:8},65),
level('Лесной квартал',6,[[4,1],[24,5],[21,8],[51,ship]],{8:10},0,9,[13,33,43]),
level('Час пик',6,[[1,0],[21,3],[24,6],[54,ship]],{6:12},55,0,[22,32,12]),
]
