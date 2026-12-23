export const lines = {
  head: ["There goes the think tank.", "Haircut's free. Tip's mandatory.", "Right between the bad ideas.", "Nice helmet. Keep the receipt."],
  combo: ["Line up, fellas. Plenty of me to go around.", "Anybody here on the dental plan?", "Is this a raid or a group discount?"],
  counter: ["Red means dead, sweetheart.", "Smile for the muzzle flash.", "Nice scope. Shame about the aim."],
  drum: ["Who parks gasoline in a gunfight?", "I love a good cookout.", "That's one way to clear a room."],
  hydrant: ["Great. Now it smells like wet goon.", "Free showers, you filthy animals."],
  lamp: ["Lights out, meatheads.", "Finally, a sign from above."],
  wall: ["I do open floor plans.", "There. Now it's a drive-through."],
  glass: ["I don't do windows. I UNDO windows."],
  grenade: ["Return to sender. In pieces.", "Get your own damn fireworks."],
  empty: ["My gun's on a union break.", "Nine shots. Ten idiots. Typical."],
  hit: ["Hey! That's my good spleen!", "Great. Now I gotta dry-clean the armor.", "You're paying for that."],
  launcher: ["Oh, I am absolutely keeping this."],
  boss: ["Should've gone with the extended warranty.", "You gonna flex that other one?"]
}
export type Quip = keyof typeof lines
