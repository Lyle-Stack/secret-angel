/**
 * What the pictures of the library have in common, and what each one shows.
 * The words go to an image model as they are, so they are in English.
 */

/** The look, the same for every picture. */
export const STYLE = `STYLE (identical in every picture)
A printed magazine illustration: a witty visual metaphor in which ONE enormous everyday object BECOMES a place, and two tiny people live in it.

1. TEXTURE is the most important thing. Everything, including every background, is covered in strong, visible, mottled grain: dry gouache and chalky colored pencil rubbed over rough handmade paper, like felt or risograph print. Every color area is broken up by thousands of tiny lighter and darker flecks of neighboring hues. Edges are slightly rough and fuzzy. No area is smooth, flat or cleanly digital.
2. CROP: extreme close-up of the object. It fills 60 to 80 percent of the picture and is cut off by at least two edges of the frame, so it feels monumental. Never a whole object floating in the middle of an empty background. Strong diagonal composition, seen from high above at a steep angle.
3. SCALE: the two people are very small, only about one seventh of the picture height, dwarfed by the object.
4. PEOPLE: slim adults with natural, realistic proportions and small heads, elegant and precise like figures in an architect's model, in clear storytelling poses. Seen from the side or from behind; faces so tiny that only a simple profile shows, never a blank empty face. Friend A: short black hair, pale yellow shirt, dark navy trousers, black shoes. Friend B: shoulder-length black hair, white blouse, coral-red skirt, black shoes. Two friends, not a couple.
5. LIGHT: low, strong sun. Each person casts a long, narrow, slanting shadow two to three times their height, in cool blue-gray with streaky pencil texture. The object casts a big, dark, cool shadow and shows clear light and dark sides with rich pencil shading.
6. COLOR: vivid coral red, denim blue, deep teal, pale mint green, sunny yellow, salmon and warm off-white. High contrast between a warm and a cool color in every picture. Fresh and luminous.`;

/** What the model does when it is not told otherwise. */
export const AVOID = `DO NOT make it look like vector art, flat corporate illustration, stock illustration, isometric art, a 3D render or a product mockup. No ink outlines, no smooth gradients, no chunky cartoon bodies, no big heads. No text, letters, numbers, logos, signatures or watermarks.`;

/**
 * One scene per task, by its title in `public/library.json`: an everyday
 * object that has become a place, and what the two friends do there.
 */
export const SCENES: Readonly<Record<string, string>> = {
  三十分鐘不滑手機:
    "Pale mint green ground. An unplugged giant white charging cable hangs down from the top edge in one big loop and has become a swing. The two friends sit on it side by side, legs dangling, deep in conversation. Below them an enormous smartphone lies face down, cut off by the bottom and right edges, forgotten.",
  巷口散步隊:
    "Salmon ground. An enormous woven straw hat, cut off by three edges, is a round hill: its wide brim is a circular walking path and its denim-blue hatband is the wall beside it. The two friends stroll along the brim, talking, one gesturing with a hand.",
  一首歌的故事:
    "Coral red background. An enormous vinyl record, cut off by two edges, is a deep teal pond, its grooves fine ripples of water. The silver tonearm of the record player reaches out over it like a pier. The two friends sit on the end of the pier, feet dangling above the ripples, listening.",
  手寫小卡交換所:
    "Denim blue background. An enormous off-white folded greeting card stands open like two tall buildings facing each other, cut off by the top and side edges. Each wall has one small window cut into it. The two friends lean out of the opposite windows and pass each other a tiny coral-red envelope across the gap.",
  童年零食交換:
    "Sunny yellow ground. An enormous spiral lollipop in coral and white, cut off by the edge, balances across a giant gumdrop and has become a seesaw. The two friends sit far apart on its stick, one up in the air and one down, each holding out a small wrapped candy.",
  我的口袋名單:
    "The whole picture is an extreme close-up of denim-blue jeans with a giant pocket and thick yellow stitching. A steaming coral-red bowl of noodles peeks out of the pocket like a secret restaurant. The face of the pocket is plain denim, without any decorative stitching. The two friends climb up the yellow stitches as if they were a ladder, the first turning back to beckon the other.",
  幸福調查局:
    "Dull blue-gray grassland. An enormous hand, cut off by the top edge, holds a giant magnifying glass over the ground. Only inside the lens the same grass turns into a glowing meadow of yellow and white flowers. The two friends stand inside that bright circle, looking around in wonder.",
  夢想收集員:
    "Deep teal night sky. An enormous soft white pillow, cut off by the bottom and side edges, is a snowy hill with deep folds. The two friends stand on top of it; one catches small yellow stars with a long-handled net, the other holds up an open jar to receive them.",
  人生智慧採集家:
    "Pale mint green background. An enormous wrinkled elderly hand, cut off by the top edge, tilts a giant round clay teapot. The golden tea falls like a waterfall into a huge cup below. The two friends stand on the rim of the cup, reaching out small bowls to catch some of it.",
  城市讚美計畫:
    "Denim blue background. An enormous coral-red megaphone, cut off by the left and top edges, lies on its side like a cave. Instead of sound, a flood of yellow and white flowers pours out of it. One friend speaks into the small end; the other stands in front, arms open, showered in flowers.",
  一朵花的祝福:
    "Salmon ground. One enormous yellow gerbera daisy, its petals cut off by the top and right edges, towers like a parasol. The two friends carry its thick green stem on their shoulders, one behind the other, leaning forward with the effort, on the way to deliver it.",
  一杯飲料的力量:
    "Hot coral-red ground in blazing sun. An enormous glass of iced tea with a lemon slice, cut off by the top and right edges, throws one big cool blue shadow. Inside that shadow a street sweeper in a teal uniform rests on a small bench, broom beside them, while the two friends walk up with a small cup.",
  感謝快遞員:
    "Sunny yellow background. The top of an enormous denim-blue gift box, cut off by three edges, is a plain. Its giant coral-red satin bow forms two high loops like a tunnel. The two friends ride one small mint-green scooter through the loop, a tiny wrapped present on the back.",
  愛心物資募集隊:
    "Deep teal background. An enormous cream knitted sweater hangs from the top edge, and one of its long sleeves has become a slide leading down into a giant open cardboard box. One friend sends a small teddy bear and books down the sleeve; the other waits at the box to receive them.",
  城市美容師:
    "Bird's-eye view of an endless bright green lawn, seen as a head of long hair. An enormous coral-red comb, cut off by the right edge, is being pushed through it by the two friends: the grass behind it is neatly combed in lines, and a bottle, a can and crumpled paper are caught between its teeth.",
  城市觀光客:
    "Denim blue background. An enormous unfolded paper map without any writing, cut off by three edges, is a landscape: its creases rise as mountain ridges, a teal river runs along a fold, and a tiny temple and lighthouse stand up like paper cut-outs. The two friends with backpacks hike along the ridge of a fold.",
  在地美食偵探:
    "Pale mint green background. An enormous round bamboo steamer, cut off by three edges, is a valley, its giant soup dumplings soft white hills among drifting steam. The two friends explore between them, one crouching with a small magnifying glass, the other pointing ahead.",
  尋找城市達人:
    "Salmon background. Two enormous hands of an old potter, cut off by the side edges, shape a giant spinning denim-blue clay bowl. The two friends sit on the rim of the turning bowl like spectators in a stadium, looking up at the hands.",
  "100 元成長投資":
    "Coral red background. An enormous plant, cut off by the top and side edges, grows out of a giant plain gold coin half buried in dark soil. Its huge leaves are open books with blank pages. One friend sits reading on a leaf; the other waters the soil with a small watering can.",
  人生電影劇照:
    "Sunny yellow background. An enormous dark teal strip of film curls down from the top edge to the bottom edge like a tall building with window frames. In one glowing frame a friend makes a heroic leap; in the next the other friend holds an open umbrella against a painted wind.",
  輕鬆運動邀請賽:
    "Pale mint green court with one white line. An enormous badminton racket, cut off by the top and right edges, stands on its side as the net, and its strings throw a long grid of cool shadow over the ground. The two friends jump and swing small rackets on both sides, a tiny shuttlecock between them.",
};
