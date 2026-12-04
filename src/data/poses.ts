import type {
  PoseCategory,
  PoseDifficulty,
  PoseReference,
} from '../types/photography';

export interface PoseCategoryOption {
  id: PoseCategory;
  label: string;
}

export const POSE_CATEGORIES: readonly PoseCategoryOption[] = [
  { id: 'solo-portrait', label: 'Solo Portrait' },
  { id: 'couple', label: 'Couple' },
  { id: 'graduation', label: 'Graduation / Convocation' },
  { id: 'editorial', label: 'Editorial / Fashion' },
] as const;

export const POSE_DIFFICULTIES: readonly PoseDifficulty[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
] as const;

export const POSE_LIBRARY: readonly PoseReference[] = [
  {
    id: 'solo-weight-shift',
    title: '45° Back-Foot Weight Shift',
    subjectCount: 'solo',
    category: 'solo-portrait',
    difficulty: 'Beginner',
    framing: 'waist-up',
    silhouetteId: 'solo-weight-shift',
    silhouetteSvgPath: 'M60,30',
    directorCues: [
      'Turn your chest 45 degrees toward the light, then bring just your eyes back to my lens.',
      'Shift 80% of your weight onto your back foot so your front shoulder relaxes.',
      'Push your forehead slightly toward me and drop your chin half an inch.',
    ],
    whyItWorks:
      'Angling the torso slims the frame naturally and adds three-dimensional depth instead of a flat passport-photo stance.',
    mistakeVsFix: {
      mistake: 'Shoulders squared flat to the camera with weight locked evenly on both heels.',
      fix: 'Angle shoulders 45° and bend the front knee slightly to create an effortless S-curve.',
    },
    recommendedFocalMm: [50, 85],
    cameraAngle: 'eye-level',
  },
  {
    id: 'solo-over-shoulder',
    title: 'Over-the-Shoulder Glance',
    subjectCount: 'solo',
    category: 'solo-portrait',
    difficulty: 'Intermediate',
    framing: 'close-up',
    silhouetteId: 'solo-over-shoulder',
    silhouetteSvgPath: 'M60,30',
    directorCues: [
      'Angle your back three-quarters away from me and let your near shoulder drop low.',
      'Turn just your chin over that shoulder until your nose stops before your cheek edge.',
      'Take a slow breath out through parted lips and hold eye contact for two seconds.',
    ],
    whyItWorks:
      'A gentle turn creates dynamic tension along the neck and jawline while drawing instant attention to the eyes.',
    mistakeVsFix: {
      mistake: 'Hunching the near shoulder up toward the ear, which hides the neck.',
      fix: 'Drop the front shoulder down and slightly back so the neckline stays open and graceful.',
    },
    recommendedFocalMm: [85, 135],
    cameraAngle: 'slightly-high',
  },
  {
    id: 'solo-wall-lean',
    title: 'Relaxed Wall Lean & Pocket Anchor',
    subjectCount: 'solo',
    category: 'solo-portrait',
    difficulty: 'Beginner',
    framing: 'full-body',
    silhouetteId: 'solo-wall-lean',
    silhouetteSvgPath: 'M60,30',
    directorCues: [
      'Rest one shoulder blade lightly against the wall and cross your outside ankle over the inside.',
      'Hook just your thumb into your front pocket so your fingers stay visible.',
      'Lean your chest a fraction forward off the wall so you look engaged, not slouched.',
    ],
    whyItWorks:
      'Giving hands and feet a clear anchor removes stiffness immediately for camera-shy subjects.',
    mistakeVsFix: {
      mistake: 'Burying the entire hand deep in the pocket, making the arm look amputated at the wrist.',
      fix: 'Rest only the thumb or fingertips on the pocket seam so the hand keeps a clean silhouette.',
    },
    recommendedFocalMm: [35, 85],
    cameraAngle: 'eye-level',
  },
  {
    id: 'couple-forehead-close',
    title: 'Forehead-to-Temple Close Connection',
    subjectCount: 'couple',
    category: 'couple',
    difficulty: 'Beginner',
    framing: 'waist-up',
    silhouetteId: 'couple-forehead-close',
    silhouetteSvgPath: 'M60,30',
    directorCues: [
      'Stand chest-to-chest like you are sharing a quiet secret, leaving zero daylight between your shoulders.',
      'Rest your foreheads gently together and close your eyes—ignore the camera completely.',
      'Whisper what you want for dinner tonight so you get a real laugh instead of a stiff smile.',
    ],
    whyItWorks:
      'Closing the physical gap and giving a playful prompt produces authentic expressions within seconds.',
    mistakeVsFix: {
      mistake: 'Leaning heads together while hips stay two feet apart, forming an awkward A-frame.',
      fix: 'Step toes close first so torsos stay naturally aligned before tilting foreheads in.',
    },
    recommendedFocalMm: [50, 85],
    cameraAngle: 'eye-level',
  },
  {
    id: 'couple-walk-glance',
    title: 'Stroll Hand-in-Hand & Look Back',
    subjectCount: 'couple',
    category: 'couple',
    difficulty: 'Intermediate',
    framing: 'full-body',
    silhouetteId: 'couple-walk-glance',
    silhouetteSvgPath: 'M60,30',
    directorCues: [
      'Walk slowly toward me at half your normal speed while swinging your linked hands gently.',
      'Bump shoulders slightly as you walk and look at each other on every third step.',
      'On my count of three, one of you glance back over your shoulder right at my lens.',
    ],
    whyItWorks:
      'Gentle motion breaks frozen posture and creates lively candid fabric movement and genuine laughter.',
    mistakeVsFix: {
      mistake: 'Walking too fast straight down the center so one partner gets hidden behind the other.',
      fix: 'Walk at a slight diagonal stagger at half-pace so both faces stay clear and in the same focal plane.',
    },
    recommendedFocalMm: [35, 50],
    cameraAngle: 'eye-level',
  },
  {
    id: 'couple-seated-wrap',
    title: 'Seated Wrap & Chin-on-Shoulder',
    subjectCount: 'couple',
    category: 'couple',
    difficulty: 'Advanced',
    framing: 'seated',
    silhouetteId: 'couple-seated-wrap',
    silhouetteSvgPath: 'M60,30',
    directorCues: [
      'Sit slightly staggered on the bench so the back partner wraps loosely around the front waist.',
      'Front partner: lean back just 20% and place your hand gently over your partner’s forearm.',
      'Both chins angle toward the bright side of the street—soften your grip so no knuckles whiten.',
    ],
    whyItWorks:
      'Layered overlapping planes create an intimate triangle composition with effortless visual flow.',
    mistakeVsFix: {
      mistake: 'Clenching hands tightly on arms or squishing cheeks flat together.',
      fix: 'Keep fingertips feather-light and maintain a subtle breath of space around jawlines.',
    },
    recommendedFocalMm: [50, 85],
    cameraAngle: 'slightly-high',
  },
  {
    id: 'grad-scroll-diagonal',
    title: 'Scroll & Gown Diagonal Stance',
    subjectCount: 'solo',
    category: 'graduation',
    difficulty: 'Beginner',
    framing: 'waist-up',
    silhouetteId: 'grad-scroll-diagonal',
    silhouetteSvgPath: 'M60,30',
    directorCues: [
      'Hold your diploma scroll diagonally across your waist with both hands so the gown stays structured.',
      'Turn your mortarboard tassel cleanly to the side away from the light so it doesn’t shadow your eye.',
      'Angle your torso 45° and lift your chin slightly so the cap brim doesn’t cast a dark bar across your face.',
    ],
    whyItWorks:
      'Diagonal hand placement breaks up the dark boxy volume of a graduation gown and frames the stole cleanly.',
    mistakeVsFix: {
      mistake: 'Tilting the head downward, causing the mortarboard brim to throw harsh shadows across the eyes.',
      fix: 'Keep chin level or slightly raised and position the camera just above eye-level.',
    },
    recommendedFocalMm: [50, 85],
    cameraAngle: 'slightly-high',
  },
  {
    id: 'grad-cap-toss',
    title: 'Hero Low-Angle Cap Toss',
    subjectCount: 'solo',
    category: 'graduation',
    difficulty: 'Intermediate',
    framing: 'full-body',
    silhouetteId: 'grad-cap-toss',
    silhouetteSvgPath: 'M60,30',
    directorCues: [
      'Step your front foot forward like a lunge and hold the cap firmly by its corner at chest height.',
      'On three, toss the cap straight up—not forward—and keep your arms raised wide in celebration.',
      'Keep your eyes tilted up toward the flying cap with a huge open-mouth laugh.',
    ],
    whyItWorks:
      'Shooting low against clean sky elevates the graduate heroically and gives the flying mortarboard crisp separation.',
    mistakeVsFix: {
      mistake: 'Throwing the cap straight at the lens or dropping arms immediately after release.',
      fix: 'Toss vertically above the head, keep arms high for a full second, and shoot at 1/1000s+.',
    },
    recommendedFocalMm: [24, 35],
    cameraAngle: 'low',
  },
  {
    id: 'grad-stole-step',
    title: 'Classic Stole Hold & Architectural Step',
    subjectCount: 'solo',
    category: 'graduation',
    difficulty: 'Beginner',
    framing: 'full-body',
    silhouetteId: 'grad-stole-step',
    silhouetteSvgPath: 'M60,30',
    directorCues: [
      'Place one foot one step higher on the campus stairs and rest your back leg straight.',
      'Pinch the edges of your graduation stole gently near collarbone height with relaxed elbows.',
      'Look past my shoulder toward the campus archway, then slowly turn a proud smile to the lens.',
    ],
    whyItWorks:
      'Staggered stair height elongates posture cleanly and showcases regalia colors against historic architecture.',
    mistakeVsFix: {
      mistake: 'Grabbing the stole tightly in fists with elbows pinned flat against the ribs.',
      fix: 'Use light fingertips and let a small triangle of air show between elbows and torso.',
    },
    recommendedFocalMm: [50, 85],
    cameraAngle: 'eye-level',
  },
  {
    id: 'editorial-triangle-power',
    title: 'Sculpted Triangle Arm & Power Stance',
    subjectCount: 'solo',
    category: 'editorial',
    difficulty: 'Intermediate',
    framing: 'full-body',
    silhouetteId: 'editorial-triangle-power',
    silhouetteSvgPath: 'M60,30',
    directorCues: [
      'Plant your feet wider than shoulder-width and pop your weight sharply into your right hip.',
      'Rest the back of one hand lightly on your hip bone so your elbow carves a crisp triangle of negative space.',
      'Drop your expression to a calm, confident gaze right down the barrel of the lens.',
    ],
    whyItWorks:
      'Strong geometric limb triangles paired with a low camera angle create unmistakable magazine authority.',
    mistakeVsFix: {
      mistake: 'Pointing the elbow straight at the lens, which foreshortens the arm awkwardly.',
      fix: 'Angle the elbow slightly backward at 45° so the entire arm line reads cleanly in silhouette.',
    },
    recommendedFocalMm: [35, 50],
    cameraAngle: 'low',
  },
  {
    id: 'editorial-jawline-frame',
    title: 'Jawline Fingertip Frame',
    subjectCount: 'solo',
    category: 'editorial',
    difficulty: 'Advanced',
    framing: 'close-up',
    silhouetteId: 'editorial-jawline-frame',
    silhouetteSvgPath: 'M60,30',
    directorCues: [
      'Turn the thin pinky side of your hand toward the camera—never the flat back of your palm.',
      'Brush two fingertips feather-light along your jawline without pressing into your skin.',
      'Elongate the back of your neck and soften your mouth like you are about to speak.',
    ],
    whyItWorks:
      'Showing the slender blade of the hand adds refined editorial polish while framing cheekbones gracefully.',
    mistakeVsFix: {
      mistake: 'Pressing the flat palm heavily against the cheek, distorting facial contours.',
      fix: 'Hover fingertips barely touching the jawline with the narrow edge of the hand facing the lens.',
    },
    recommendedFocalMm: [85, 135],
    cameraAngle: 'eye-level',
  },
  {
    id: 'editorial-seated-lean',
    title: 'Seated Diagonal Lean Forward',
    subjectCount: 'solo',
    category: 'editorial',
    difficulty: 'Advanced',
    framing: 'seated',
    silhouetteId: 'editorial-seated-lean',
    silhouetteSvgPath: 'M60,30',
    directorCues: [
      'Perch on the very front edge of the stool—never sink back into the chair.',
      'Extend one leg diagonally toward the lower corner of the frame and tuck the other heel under.',
      'Rest one forearm gently across your knee and lean your chest 15 degrees toward my lens.',
    ],
    whyItWorks:
      'Leaning forward activates posture, adds strong diagonal flow, and brings the face closer to the key light.',
    mistakeVsFix: {
      mistake: 'Pointing both knees straight at the camera, which foreshortens thighs unflatteringly.',
      fix: 'Turn knees 45° to the side and extend the lower leg along a diagonal.',
    },
    recommendedFocalMm: [50, 85],
    cameraAngle: 'slightly-high',
  },
] as const;
