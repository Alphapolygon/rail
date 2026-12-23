// The static atlas files live alongside the build. Decode them before the
// 3D scene is constructed to prevent an empty first wave on a cold load.
function sprite(path:string){
  const image=new Image()
  image.src=import.meta.env.BASE_URL+path
  return image
}
export const horizon=sprite('horizon.webp')
export const cookie=sprite('cookie.webp')
export const landmarks=sprite('landmarks.webp')
export const krampus=sprite('krampus.webp')
export const elves=sprite('elves.webp')
export const hands=sprite('hands.webp')
export const magazine=sprite('magazine.webp')
export async function ready(){
  await Promise.all([cookie.decode(),landmarks.decode(),horizon.decode(),elves.decode(),krampus.decode(),hands.decode(),magazine.decode()])
}
