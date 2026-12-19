/* Fuel & Lift — app data.
   Nutrition: USDA values per 100 g (meat raw, rice cooked). Edit freely. */
window.APP_DATA = (function () {
  const foods = [
    { id: 'chicken', name: 'Chicken breast (raw)', cat: 'protein', per: [120, 22.5, 0, 2.6] },
    { id: 'beef', name: 'Lean ground beef 93/7 (raw)', cat: 'protein', per: [152, 20.9, 0, 7.0] },
    { id: 'egg', name: 'Whole eggs', cat: 'protein', per: [143, 12.6, 0.7, 9.5], each: 50, unit: 'egg' },
    { id: 'pork', name: 'Pork tenderloin (raw)', cat: 'protein', per: [120, 21.0, 0, 3.5] },
    { id: 'cottage', name: 'Cottage cheese, 2%', cat: 'protein', per: [84, 11.0, 4.3, 2.3] },
    { id: 'yogurt', name: 'Greek yogurt, nonfat', cat: 'protein', per: [59, 10.3, 3.6, 0.4] },
    { id: 'sweetpot', name: 'Sweet potatoes', cat: 'carbs', per: [86, 1.6, 20.1, 0.1] },
    { id: 'potato', name: 'Potatoes', cat: 'carbs', per: [79, 2.1, 18.0, 0.1] },
    { id: 'brownrice', name: 'Brown rice (cooked)', cat: 'carbs', per: [123, 2.7, 25.6, 1.0] },
    { id: 'ricecake', name: 'Plain rice cakes', cat: 'carbs', per: [387, 8.2, 81.5, 2.8], each: 9, unit: 'cake' },
    { id: 'broccoli', name: 'Broccoli', cat: 'carbs', per: [34, 2.8, 6.6, 0.4] },
    { id: 'banana', name: 'Banana', cat: 'fruit', per: [89, 1.1, 22.8, 0.3] },
    { id: 'apple', name: 'Apple', cat: 'fruit', per: [52, 0.3, 13.8, 0.2] },
    { id: 'blueberry', name: 'Blueberries', cat: 'fruit', per: [57, 0.7, 14.5, 0.3] },
    { id: 'strawberry', name: 'Strawberries', cat: 'fruit', per: [32, 0.7, 7.7, 0.3] },
    { id: 'orange', name: 'Orange', cat: 'fruit', per: [47, 0.9, 11.8, 0.1] },
    { id: 'pineapple', name: 'Pineapple', cat: 'fruit', per: [50, 0.5, 13.1, 0.1] },
    { id: 'mango', name: 'Mango', cat: 'fruit', per: [60, 0.8, 15.0, 0.4] },
    { id: 'grapes', name: 'Grapes', cat: 'fruit', per: [69, 0.7, 18.1, 0.2] }
  ];

  // Grams of each ingredient per serving. 4 servings per batch.
  const recipes = {
    A: [
      { id: 'A1', name: 'Chicken, broccoli & brown rice bowls', meal: 'Lunch', serv: 4, ing: { chicken: 200, brownrice: 200, broccoli: 150 },
        steps: ['Season the chicken with salt, pepper, garlic powder and paprika. Bake at 425°F for 18–22 min, to 165°F inside.', 'Cook the brown rice while the chicken bakes.', 'Steam the broccoli for 4–5 min so it stays bright.', 'Slice the chicken and weigh everything into 4 containers.'] },
      { id: 'A2', name: 'Beef & sweet potato skillet', meal: 'Dinner', serv: 4, ing: { beef: 225, sweetpot: 250, broccoli: 100 },
        steps: ['Dice the sweet potatoes and roast at 425°F for about 25 min.', 'Brown the beef with cumin, chili powder and salt.', 'Add the broccoli to the pan for the last 4 min.', 'Fold in the sweet potatoes and split into 4 containers.'] },
      { id: 'A3', name: 'Egg & potato breakfast bake', meal: 'Breakfast', serv: 4, ing: { egg: 150, potato: 200, cottage: 100, broccoli: 50 },
        steps: ['Dice the potatoes and microwave or parboil for 8 min.', 'Whisk 12 eggs with the cottage cheese, salt and pepper.', 'Spread potatoes and chopped broccoli in a sprayed 9×13 dish and pour the eggs over.', 'Bake at 375°F for 30–35 min until set. Cut into 4.'] },
      { id: 'A4', name: 'Greek yogurt berry bowls', meal: 'Snack', serv: 4, ing: { yogurt: 250, blueberry: 75, strawberry: 75, banana: 60 },
        steps: ['Spoon 250 g of yogurt into each of 4 jars.', 'Top with blueberries and sliced strawberries.', 'Add the banana when you eat it so it doesn’t brown.'] },
      { id: 'A5', name: 'Cottage cheese rice cake stack', meal: 'Snack', serv: 4, ing: { cottage: 150, ricecake: 18, pineapple: 80 },
        steps: ['Make fresh: spread the cottage cheese over 2 rice cakes.', 'Top with pineapple and a pinch of cinnamon.'] }
    ],
    B: [
      { id: 'B1', name: 'Roast pork tenderloin, potatoes & broccoli', meal: 'Dinner', serv: 4, ing: { pork: 200, potato: 250, broccoli: 150 },
        steps: ['Rub the pork with garlic, rosemary, salt and pepper.', 'Roast cubed potatoes at 425°F for 15 min, then add the pork.', 'Roast 20–25 min more, to 145°F inside, adding broccoli for the last 10 min.', 'Rest the pork 5 min, slice and split into 4.'] },
      { id: 'B2', name: 'Chicken & sweet potato traybake', meal: 'Lunch', serv: 4, ing: { chicken: 200, sweetpot: 225, broccoli: 100 },
        steps: ['Cube the chicken and sweet potatoes; toss with smoked paprika, garlic and salt.', 'Spread over 2 trays and roast at 425°F for 25 min.', 'Add the broccoli for the last 10 min, then portion into 4.'] },
      { id: 'B3', name: 'Beef & brown rice taco bowls', meal: 'Dinner', serv: 4, ing: { beef: 200, brownrice: 200, broccoli: 100, yogurt: 50 },
        steps: ['Brown the beef with taco spices and a splash of water.', 'Cook the brown rice and steam the broccoli.', 'Build 4 bowls. Top each with 50 g Greek yogurt in place of sour cream.'] },
      { id: 'B4', name: 'Cottage cheese scrambled eggs', meal: 'Breakfast', serv: 4, ing: { egg: 150, cottage: 100, ricecake: 18, orange: 130 },
        steps: ['Make fresh: whisk 3 eggs with 100 g cottage cheese.', 'Cook low and slow in a sprayed pan, stirring gently.', 'Serve with 2 rice cakes and an orange.'] },
      { id: 'B5', name: 'Mango strawberry yogurt jars', meal: 'Snack', serv: 4, ing: { yogurt: 250, mango: 100, strawberry: 100 },
        steps: ['Layer yogurt, diced mango and sliced strawberries in 4 jars.', 'They keep 3–4 days in the fridge.'] }
    ]
  };

  // Exercises. start = starting working weight in lb (0 = bodyweight).
  // inc = lb added when every set hits the top of the rep range.
  // video = optional link to your preferred demo video; if empty the app opens a YouTube search.
  const X = (id, name, sets, lo, hi, start, inc, rest, cues, avoid, extra) =>
    Object.assign({ id, name, sets, lo, hi, start, inc, rest, cues, avoid, video: '' }, extra || {});
  const exercises = [
    // Upper A
    X('inc_db_press', 'Incline dumbbell press', 3, 8, 10, 60, 5, 150,
      ['Set the bench to about 30°.', 'Lower the dumbbells to chest level with elbows about 45° from your body.', 'Press up and slightly in until your arms are straight.'],
      ['Bouncing the dumbbells off your chest.'], { perDb: true }),
    X('pullup_w', 'Weighted pull-up', 3, 6, 8, 25, 5, 150,
      ['Start from a full hang with shoulders pulled down.', 'Pull your chest toward the bar, driving elbows down.', 'Lower all the way under control.'],
      ['Kipping or cutting reps short.'], { added: true }),
    X('cable_row', 'Seated cable row', 3, 10, 12, 125, 10, 120,
      ['Sit tall with a slight knee bend.', 'Pull the handle to your stomach, squeezing shoulder blades together.', 'Pause one second, then let your arms stretch forward.'],
      ['Rocking your torso to move the weight.']),
    X('lat_raise', 'Dumbbell lateral raise', 3, 12, 15, 20, 5, 90,
      ['Lean slightly forward with soft elbows.', 'Raise out to the sides to about shoulder height, leading with the elbows.', 'Lower slowly.'],
      ['Shrugging or swinging the weight up.'], { perDb: true }),
    X('oh_tri', 'Overhead cable triceps extension', 2, 10, 12, 50, 5, 90,
      ['Face away from the cable with the rope behind your head.', 'Keep your elbows pointing forward and fairly still.', 'Straighten your arms, then let the rope travel back for a deep stretch.'],
      ['Elbows flaring out wide.']),
    X('inc_curl', 'Incline dumbbell curl', 2, 10, 12, 25, 5, 90,
      ['Bench at about 45°, arms hanging straight down.', 'Curl without moving your upper arms.', 'Lower slowly to a full stretch.'],
      ['Swinging your shoulders forward.'], { perDb: true }),
    // Lower A
    X('squat', 'Back squat', 3, 6, 8, 235, 10, 180,
      ['Bar on your upper back, feet about shoulder-width, toes slightly out.', 'Brace your core and sit down between your hips until your thighs are at least parallel.', 'Drive up with knees tracking over your toes.'],
      ['Knees caving in.', 'Heels lifting off the floor.']),
    X('rdl', 'Romanian deadlift', 3, 8, 10, 205, 10, 150,
      ['Start standing with the bar at your hips and soft knees.', 'Push your hips back and slide the bar down your thighs until you feel a strong hamstring stretch.', 'Drive your hips forward to stand.'],
      ['Rounding your back to reach lower.']),
    X('bss', 'Bulgarian split squat', 2, 8, 10, 40, 5, 120,
      ['Back foot on a bench, front foot far enough forward to drop straight down.', 'Lower until the back knee nearly touches the floor.', 'Push through the front foot to stand. Do all reps, then switch legs.'],
      ['Pushing off with the back leg.'], { perDb: true, perSide: true }),
    X('leg_curl', 'Lying leg curl', 3, 10, 12, 90, 10, 90,
      ['Knees just off the edge of the pad, roller above your heels.', 'Curl as far as you can and squeeze.', 'Lower slowly.'],
      ['Hips lifting off the pad.']),
    X('calf_stand', 'Standing calf raise', 3, 10, 15, 160, 10, 60,
      ['Balls of your feet on the edge of the step.', 'Lower into a deep stretch and pause.', 'Rise as high as you can.'],
      ['Bouncing out of the bottom.']),
    X('cable_crunch', 'Cable crunch', 2, 12, 15, 100, 10, 60,
      ['Kneel facing the cable with the rope beside your head.', 'Curl your ribs toward your hips, rounding your spine.', 'Return slowly.'],
      ['Sitting back with your hips instead of crunching.']),
    // Upper B
    X('bench', 'Barbell bench press', 3, 6, 8, 195, 5, 180,
      ['Eyes under the bar, shoulder blades squeezed back and down, feet planted.', 'Lower the bar to mid-chest with elbows tucked at about 45–70°.', 'Press back up over your shoulders.'],
      ['Bouncing the bar off your chest.', 'Hips lifting off the bench.']),
    X('cs_row', 'Chest-supported dumbbell row', 3, 8, 10, 70, 5, 120,
      ['Chest on an incline bench, dumbbells hanging.', 'Row toward your hips with elbows close to your body.', 'Pause, then lower fully.'],
      ['Lifting your chest off the pad.'], { perDb: true }),
    X('db_ohp', 'Seated dumbbell shoulder press', 3, 8, 10, 50, 5, 120,
      ['Back against an upright bench, dumbbells at shoulder height.', 'Press up until your arms are straight.', 'Lower to about ear level.'],
      ['Arching your lower back.'], { perDb: true }),
    X('pulldown', 'Lat pulldown', 3, 10, 12, 150, 10, 120,
      ['Thighs locked under the pad, grip a little wider than your shoulders.', 'Pull the bar to your upper chest, driving elbows down.', 'Let it rise until your arms are straight.'],
      ['Leaning far back to move the weight.']),
    X('cable_fly', 'Cable fly', 2, 12, 15, 30, 5, 90,
      ['Handles at chest height with a slight bend in your elbows.', 'Bring your hands together in a wide arc.', 'Open back up to a chest stretch.'],
      ['Turning it into a press.']),
    X('ez_curl', 'EZ-bar curl', 2, 10, 12, 70, 5, 90,
      ['Elbows at your sides.', 'Curl up without leaning back.', 'Lower slowly.'],
      ['Swinging the weight up.']),
    // Lower B
    X('deadlift', 'Deadlift', 3, 5, 5, 275, 10, 180,
      ['Stand with the bar over mid-foot, shins about an inch away.', 'Hinge down and grip just outside your legs. Brace and pull the slack out of the bar.', 'Push the floor away; hips and shoulders rise together, bar dragging up your legs.', 'Finish standing tall with glutes squeezed. Lower the same way.'],
      ['Rounding your lower back.', 'Letting the bar drift away from your legs.']),
    X('leg_press', 'Leg press', 3, 10, 12, 360, 10, 120,
      ['Feet shoulder-width in the middle of the platform.', 'Lower until your knees reach about 90°, or as deep as your lower back stays on the pad.', 'Press through your whole foot; stop just short of locking the knees.'],
      ['Lower back lifting off the pad.', 'Knees caving inward.']),
    X('walk_lunge', 'Dumbbell walking lunge', 2, 10, 12, 35, 5, 90,
      ['Hold the dumbbells at your sides, torso tall.', 'Take a long step and lower until the back knee nearly touches the floor.', 'Drive through the front heel straight into the next step.'],
      ['Front knee caving in.', 'Short, choppy steps.'], { perDb: true, perSide: true }),
    X('leg_ext', 'Leg extension', 3, 12, 15, 110, 10, 90,
      ['Line your knee up with the machine’s pivot; pad just above the ankles.', 'Straighten fully and pause one second at the top.', 'Lower under control for 2–3 seconds.'],
      ['Kicking the weight up with momentum.']),
    X('seated_calf', 'Seated calf raise', 3, 12, 15, 90, 10, 60,
      ['Balls of the feet on the edge, pad snug on your lower thighs.', 'Lower into a deep stretch and pause 1–2 seconds.', 'Rise as high as you can and squeeze.'],
      ['Bouncing out of the bottom.']),
    X('hlr', 'Hanging leg raise', 2, 10, 15, 0, 0, 60,
      ['Hang with shoulders pulled down, not shrugged.', 'Curl your pelvis up as you raise your legs; bent knees are fine.', 'Lower slowly without swinging.'],
      ['Swinging to get the legs up.'])
  ];

  const days = {
    UA: { name: 'Upper body A', focus: 'Chest & back emphasis', dow: 1, ex: ['inc_db_press', 'pullup_w', 'cable_row', 'lat_raise', 'oh_tri', 'inc_curl'] },
    LA: { name: 'Lower body A', focus: 'Squat focus', dow: 2, ex: ['squat', 'rdl', 'bss', 'leg_curl', 'calf_stand', 'cable_crunch'] },
    UB: { name: 'Upper body B', focus: 'Shoulder & arm emphasis', dow: 4, ex: ['bench', 'cs_row', 'db_ohp', 'pulldown', 'cable_fly', 'ez_curl'] },
    LB: { name: 'Lower body B', focus: 'Hinge focus', dow: 5, ex: ['deadlift', 'leg_press', 'walk_lunge', 'leg_ext', 'seated_calf', 'hlr'] }
  };

  return { foods, recipes, exercises, days };
})();
