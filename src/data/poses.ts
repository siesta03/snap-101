import type {
  PoseCategory,
  PoseDifficulty,
  PoseEnvironment,
  PoseReference,
} from '../types/photography';

export interface PoseCategoryOption {
  id: PoseCategory;
  label: string;
}

export interface PoseEnvironmentOption {
  id: PoseEnvironment;
  label: string;
  shortLabel: string;
}

export const POSE_ENVIRONMENTS: readonly PoseEnvironmentOption[] = [
  { id: 'studio', label: 'Studio (Indoor)', shortLabel: 'Studio' },
  { id: 'outdoor', label: 'Outdoor', shortLabel: 'Outdoor' },
] as const;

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
  /* ===================== SOLO PORTRAIT (2 Studio, 2 Outdoor) ===================== */
  {
    id: 'solo-weight-shift',
    slug: 'solo-weight-shift',
    title: '45° Back-Foot Weight Shift',
    environment: 'studio',
    subjectCount: 'solo',
    category: 'solo-portrait',
    difficulty: 'Beginner',
    framing: 'waist-up',
    silhouetteId: 'solo-weight-shift',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/solo-weight-shift.svg',
    photoFocalPoint: 'center 20%',
    environmentTips: [
      'Keep the subject at least 1.5m–2m in front of a seamless paper backdrop so background shadows fall off softly.',
      'Place a 45° key softbox on the open-chest side to sculpt a clean Rembrandt or Loop pattern.',
    ],
    directorCues: [
      'Turn your chest 45 degrees toward the light, then bring just your eyes back to my lens.',
      'Shift 80% of your weight onto your back foot so your front shoulder relaxes.',
      'Push your forehead slightly toward me and drop your chin half an inch.',
    ],
    whyItWorks:
      'Angling the torso slims the frame naturally and adds three-dimensional depth instead of a flat passport-photo stance.',
    mistakeVsFix: {
      mistake:
        'Shoulders squared flat to the camera with weight locked evenly on both heels.',
      fix: 'Angle shoulders 45° and bend the front knee slightly to create an effortless S-curve.',
    },
    recommendedFocalMm: [50, 85],
    recommendedLens: '50–85mm prime (f/2.8–f/4)',
    cameraAngle: 'Eye-level',
  },
  {
    id: 'solo-over-shoulder',
    slug: 'solo-over-shoulder',
    title: 'Over-the-Shoulder Studio Glance',
    environment: 'studio',
    subjectCount: 'solo',
    category: 'solo-portrait',
    difficulty: 'Intermediate',
    framing: 'close-up',
    silhouetteId: 'solo-over-shoulder',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/solo-over-shoulder.svg',
    photoFocalPoint: 'center 22%',
    environmentTips: [
      'Position a feathered softbox slightly behind the turned shoulder for crisp jawline separation against a dark sweep.',
      'Use a silver or white bounce card just below chest height to lift catchlights into the turned eyes.',
    ],
    directorCues: [
      'Angle your back three-quarters away from me and let your near shoulder drop low.',
      'Turn just your chin over that shoulder until your nose stops before your cheek edge.',
      'Take a slow breath out through parted lips and hold eye contact for two seconds.',
    ],
    whyItWorks:
      'A gentle turn creates dynamic tension along the neck and jawline while drawing instant attention to the eyes.',
    mistakeVsFix: {
      mistake:
        'Hunching the near shoulder up toward the ear, which hides the neck.',
      fix: 'Drop the front shoulder down and slightly back so the neckline stays open and graceful.',
    },
    recommendedFocalMm: [85, 135],
    recommendedLens: '85–135mm portrait prime (f/2.0–f/2.8)',
    cameraAngle: 'Slightly above',
  },
  {
    id: 'solo-wall-lean',
    slug: 'solo-wall-lean',
    title: 'Relaxed Wall Lean & Pocket Anchor',
    environment: 'outdoor',
    subjectCount: 'solo',
    category: 'solo-portrait',
    difficulty: 'Beginner',
    framing: 'full-body',
    silhouetteId: 'solo-wall-lean',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/solo-wall-lean.jpg',
    photoFocalPoint: 'center 16%',
    environmentTips: [
      'Seek open shade along textured brick, stone, or concrete facades to avoid harsh midday raccoon-eye shadows.',
      'Shoot slightly down the length of the wall rather than flat-on so receding perspective lines frame the subject.',
    ],
    directorCues: [
      'Rest one shoulder blade lightly against the wall and cross your outside ankle over the inside.',
      'Hook just your thumb into your front pocket so your fingers stay visible.',
      'Lean your chest a fraction forward off the wall so you look engaged, not slouched.',
    ],
    whyItWorks:
      'Giving hands and feet a clear anchor removes stiffness immediately for camera-shy subjects.',
    mistakeVsFix: {
      mistake:
        'Burying the entire hand deep in the pocket, making the arm look amputated at the wrist.',
      fix: 'Rest only the thumb or fingertips on the pocket seam so the hand keeps a clean silhouette.',
    },
    recommendedFocalMm: [35, 85],
    recommendedLens: '35–85mm (f/2.0–f/2.8)',
    cameraAngle: 'Eye-level',
  },
  {
    id: 'solo-golden-walk',
    slug: 'solo-golden-walk',
    title: 'Golden-Hour Hair Tuck & Stroll',
    environment: 'outdoor',
    subjectCount: 'solo',
    category: 'solo-portrait',
    difficulty: 'Intermediate',
    framing: 'waist-up',
    silhouetteId: 'solo-golden-walk',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/solo-golden-walk.svg',
    photoFocalPoint: 'center 22%',
    environmentTips: [
      'Place the low sun 135°–160° behind the subject so golden backlight halos hair and shoulders while their face stays evenly shaded.',
      'Keep distant foliage or streetlamps 10m+ behind the subject so 85mm wide-open bokeh turns clutter into creamy glow.',
    ],
    directorCues: [
      'Take two unhurried steps along the sidewalk edge while lightly brushing hair behind your far ear.',
      'Keep your elbow relaxed away from your ribs so your forearm forms a soft diagonal.',
      'Pause on the third step and glance softly past the lens, then right into it.',
    ],
    whyItWorks:
      'A natural grooming micro-action keeps hands purposeful and authentic while golden backlight adds cinematic depth.',
    mistakeVsFix: {
      mistake:
        'Pressing the hand flat over the side of the face or blocking the eye with the forearm.',
      fix: 'Use the far hand gently behind the ear so the face remains completely unobstructed toward the camera.',
    },
    recommendedFocalMm: [50, 85],
    recommendedLens: '85mm f/1.8 prime',
    cameraAngle: 'Eye-level',
  },

  /* ===================== COUPLE (2 Studio, 2 Outdoor) ===================== */
  {
    id: 'couple-forehead-close',
    slug: 'couple-forehead-close',
    title: 'Forehead-to-Temple Close Connection',
    environment: 'studio',
    subjectCount: 'couple',
    category: 'couple',
    difficulty: 'Beginner',
    framing: 'waist-up',
    silhouetteId: 'couple-forehead-close',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/couple-forehead-close.jpg',
    photoFocalPoint: 'center 20%',
    environmentTips: [
      'Use a large octabox or umbrella centered slightly high so both faces share even soft falloff without one nose casting a shadow on the other.',
      'Step down to f/4–f/5.6 in studio strobes so both partners’ eyes stay razor-sharp together.',
    ],
    directorCues: [
      'Stand chest-to-chest like you are sharing a quiet secret, leaving zero daylight between your shoulders.',
      'Rest your foreheads gently together and close your eyes—ignore the camera completely.',
      'Whisper what you want for dinner tonight so you get a real laugh instead of a stiff smile.',
    ],
    whyItWorks:
      'Closing the physical gap and giving a playful prompt produces authentic expressions within seconds.',
    mistakeVsFix: {
      mistake:
        'Leaning heads together while hips stay two feet apart, forming an awkward A-frame.',
      fix: 'Step toes close first so torsos stay naturally aligned before tilting foreheads in.',
    },
    recommendedFocalMm: [50, 85],
    recommendedLens: '50–85mm prime (f/4.0)',
    cameraAngle: 'Eye-level',
  },
  {
    id: 'couple-studio-stool',
    slug: 'couple-studio-stool',
    title: 'Studio Stool & Back-Hug Editorial',
    environment: 'studio',
    subjectCount: 'couple',
    category: 'couple',
    difficulty: 'Intermediate',
    framing: 'seated',
    silhouetteId: 'couple-studio-stool',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/couple-studio-stool.svg',
    photoFocalPoint: 'center 22%',
    environmentTips: [
      'Pair a wooden posing stool with a low apple box under one foot so staggered heights form a natural editorial pyramid.',
      'Keep a subtle V-flat bounce opposite the key light to preserve detail in dark studio outfits.',
    ],
    directorCues: [
      'Seated partner: sit tall on the front third of the stool and angle both knees 45 degrees to the side.',
      'Standing partner: step right behind the stool, lean your torso lightly in, and rest one hand across their shoulder.',
      'Tilt heads gently inward so both eye lines stay within one hand-span of height.',
    ],
    whyItWorks:
      'Mixing seated and standing heights resolves tall/short partner height differences effortlessly on a studio sweep.',
    mistakeVsFix: {
      mistake:
        'Standing partner towering straight upright behind the stool, creating a huge vertical gap between faces.',
      fix: 'Have the standing partner lean slightly forward on bent knees or rest on a half apple box to nest faces closer.',
    },
    recommendedFocalMm: [50, 85],
    recommendedLens: '50–85mm (f/4.0–f/5.6)',
    cameraAngle: 'Slightly above',
  },
  {
    id: 'couple-walk-glance',
    slug: 'couple-walk-glance',
    title: 'Stroll Hand-in-Hand & Look Back',
    environment: 'outdoor',
    subjectCount: 'couple',
    category: 'couple',
    difficulty: 'Intermediate',
    framing: 'full-body',
    silhouetteId: 'couple-walk-glance',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/couple-walk-glance.jpg',
    photoFocalPoint: 'center 26%',
    environmentTips: [
      'Use wide tree-lined avenues, boardwalks, or bridge railings as natural leading lines converging behind the couple.',
      'Keep shutter at 1/500s+ with continuous autofocus (AF-C) so walking steps and flowing clothes freeze crisply.',
    ],
    directorCues: [
      'Walk slowly toward me at half your normal speed while swinging your linked hands gently.',
      'Bump shoulders slightly as you walk and look at each other on every third step.',
      'On my count of three, one of you glance back over your shoulder right at my lens.',
    ],
    whyItWorks:
      'Gentle motion breaks frozen posture and creates lively candid fabric movement and genuine laughter.',
    mistakeVsFix: {
      mistake:
        'Walking too fast straight down the center so one partner gets hidden behind the other.',
      fix: 'Walk at a slight diagonal stagger at half-pace so both faces stay clear and in the same focal plane.',
    },
    recommendedFocalMm: [35, 50],
    recommendedLens: '35–50mm prime (f/2.2–f/2.8)',
    cameraAngle: 'Eye-level',
  },
  {
    id: 'couple-seated-wrap',
    slug: 'couple-seated-wrap',
    title: 'Park Bench Wrap & Chin-on-Shoulder',
    environment: 'outdoor',
    subjectCount: 'couple',
    category: 'couple',
    difficulty: 'Advanced',
    framing: 'seated',
    silhouetteId: 'couple-seated-wrap',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/couple-seated-wrap.svg',
    photoFocalPoint: 'center 26%',
    environmentTips: [
      'Choose a bench under dappled tree shade with brighter sunlit foliage far behind for natural three-dimensional separation.',
      'Angle the camera 30° along the bench instead of square-on so knees and forearms lengthen gracefully.',
    ],
    directorCues: [
      'Sit slightly staggered on the bench so the back partner wraps loosely around the front waist.',
      'Front partner: lean back just 20% and place your hand gently over your partner’s forearm.',
      'Both chins angle toward the bright side of the street—soften your grip so no knuckles whiten.',
    ],
    whyItWorks:
      'Layered overlapping planes create an intimate triangle composition with effortless visual flow.',
    mistakeVsFix: {
      mistake:
        'Clenching hands tightly on arms or squishing cheeks flat together.',
      fix: 'Keep fingertips feather-light and maintain a subtle breath of space around jawlines.',
    },
    recommendedFocalMm: [50, 85],
    recommendedLens: '50–85mm (f/2.8)',
    cameraAngle: 'Slightly above',
  },

  /* ===================== GRADUATION / CONVOCATION (2 Studio, 2 Outdoor) ===================== */
  {
    id: 'grad-scroll-diagonal',
    slug: 'grad-scroll-diagonal',
    title: 'Scroll & Gown Diagonal Stance',
    environment: 'studio',
    subjectCount: 'solo',
    category: 'graduation',
    difficulty: 'Beginner',
    framing: 'waist-up',
    silhouetteId: 'grad-scroll-diagonal',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/grad-scroll-diagonal.svg',
    photoFocalPoint: 'center 20%',
    environmentTips: [
      'Keep key-light elevation moderate (25°–30°) in the studio so the mortarboard brim does not cast a dark bar across the eyes.',
      'Add a subtle rear rim light aimed at the shoulders to separate black graduation robes from dark backdrops.',
    ],
    directorCues: [
      'Hold your diploma scroll diagonally across your waist with both hands so the gown stays structured.',
      'Turn your mortarboard tassel cleanly to the side away from the light so it doesn’t shadow your eye.',
      'Angle your torso 45° and lift your chin slightly so the cap brim stays open above your brows.',
    ],
    whyItWorks:
      'Diagonal hand placement breaks up the dark boxy volume of a graduation gown and frames the stole cleanly.',
    mistakeVsFix: {
      mistake:
        'Tilting the head downward, causing the mortarboard brim to throw harsh shadows across the eyes.',
      fix: 'Keep chin level or slightly raised and position the camera just above eye-level.',
    },
    recommendedFocalMm: [50, 85],
    recommendedLens: '50–85mm prime (f/4.0)',
    cameraAngle: 'Slightly above',
  },
  {
    id: 'grad-studio-chair',
    slug: 'grad-studio-chair',
    title: 'Classic Studio Seated Regalia Portrait',
    environment: 'studio',
    subjectCount: 'solo',
    category: 'graduation',
    difficulty: 'Intermediate',
    framing: 'seated',
    silhouetteId: 'grad-studio-chair',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/grad-studio-chair.svg',
    photoFocalPoint: 'center 20%',
    environmentTips: [
      'Use an armless wooden studio chair or posing bench angled 45° away from camera so the gown drapes cleanly without bunching.',
      'Place a white foamcore reflector on the graduate’s lap (out of frame) to softly brighten eyes beneath the cap.',
    ],
    directorCues: [
      'Perch near the front edge of the studio stool so your spine stays tall and the hood colors display evenly.',
      'Rest your diploma folder diagonally across your front knee with relaxed open fingers.',
      'Lean your chest 10 degrees forward toward the softbox and offer a warm, proud smile.',
    ],
    whyItWorks:
      'Seated studio portraits deliver timeless heirloom composure while keeping stole embroidery flat and legible.',
    mistakeVsFix: {
      mistake:
        'Slumping back into a deep chair so the gown puddles across the stomach and shoulders round forward.',
      fix: 'Sit on the front edge of a firm stool and smooth the stole straight down both lapels.',
    },
    recommendedFocalMm: [85, 85],
    recommendedLens: '85mm prime (f/4.0–f/5.6)',
    cameraAngle: 'Eye-level',
  },
  {
    id: 'grad-cap-toss',
    slug: 'grad-cap-toss',
    title: 'Hero Low-Angle Cap Toss',
    environment: 'outdoor',
    subjectCount: 'solo',
    category: 'graduation',
    difficulty: 'Intermediate',
    framing: 'full-body',
    silhouetteId: 'grad-cap-toss',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/grad-cap-toss.jpg',
    photoFocalPoint: 'center 32%',
    environmentTips: [
      'Position open sky or clean campus rooflines behind the graduate so the dark airborne mortarboard pops with crisp silhouette contrast.',
      'Dial shutter speed to 1/1000s+ in burst mode to freeze the spinning tassel and peak celebratory jump.',
    ],
    directorCues: [
      'Step your front foot forward like a lunge and hold the cap firmly by its corner at chest height.',
      'On three, toss the cap straight up—not forward—and keep your arms raised wide in celebration.',
      'Keep your eyes tilted up toward the flying cap with a huge open-mouth laugh.',
    ],
    whyItWorks:
      'Shooting low against clean sky elevates the graduate heroically and gives the flying mortarboard crisp separation.',
    mistakeVsFix: {
      mistake:
        'Throwing the cap straight at the lens or dropping arms immediately after release.',
      fix: 'Toss vertically above the head, keep arms high for a full second, and shoot at 1/1000s+.',
    },
    recommendedFocalMm: [24, 35],
    recommendedLens: '24–35mm wide-angle (f/4.0)',
    cameraAngle: 'Low angle',
  },
  {
    id: 'grad-stole-step',
    slug: 'grad-stole-step',
    title: 'Classic Stole Hold & Architectural Step',
    environment: 'outdoor',
    subjectCount: 'solo',
    category: 'graduation',
    difficulty: 'Beginner',
    framing: 'full-body',
    silhouetteId: 'grad-stole-step',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/grad-stole-step.svg',
    photoFocalPoint: 'center 18%',
    environmentTips: [
      'Use historic campus colonnades or grand stone steps in late-afternoon open shade so architectural lines frame the graduate cleanly.',
      'Shoot at f/2.8–f/4.0 so the campus landmark stays recognizable while gently softening distracting passersby.',
    ],
    directorCues: [
      'Place one foot one step higher on the campus stairs and rest your back leg straight.',
      'Pinch the edges of your graduation stole gently near collarbone height with relaxed elbows.',
      'Look past my shoulder toward the campus archway, then slowly turn a proud smile to the lens.',
    ],
    whyItWorks:
      'Staggered stair height elongates posture cleanly and showcases regalia colors against historic architecture.',
    mistakeVsFix: {
      mistake:
        'Grabbing the stole tightly in fists with elbows pinned flat against the ribs.',
      fix: 'Use light fingertips and let a small triangle of air show between elbows and torso.',
    },
    recommendedFocalMm: [50, 85],
    recommendedLens: '50–85mm (f/2.8–f/4.0)',
    cameraAngle: 'Eye-level',
  },

  /* ===================== EDITORIAL / FASHION (2 Studio, 2 Outdoor) ===================== */
  {
    id: 'editorial-jawline-frame',
    slug: 'editorial-jawline-frame',
    title: 'Jawline Fingertip Frame',
    environment: 'studio',
    subjectCount: 'solo',
    category: 'editorial',
    difficulty: 'Advanced',
    framing: 'close-up',
    silhouetteId: 'editorial-jawline-frame',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/editorial-jawline-frame.jpg',
    photoFocalPoint: 'center 22%',
    environmentTips: [
      'Use a high centered beauty dish or Butterfly softbox plus a white clamshell bounce below to sculpt cheekbones cleanly.',
      'Keep a dark neutral studio backdrop 2m+ behind so skin tones and hand contours carry full graphic impact.',
    ],
    directorCues: [
      'Turn the thin pinky side of your hand toward the camera—never the flat back of your palm.',
      'Brush two fingertips feather-light along your jawline without pressing into your skin.',
      'Elongate the back of your neck and soften your mouth like you are about to speak.',
    ],
    whyItWorks:
      'Showing the slender blade of the hand adds refined editorial polish while framing cheekbones gracefully.',
    mistakeVsFix: {
      mistake:
        'Pressing the flat palm heavily against the cheek, distorting facial contours.',
      fix: 'Hover fingertips barely touching the jawline with the narrow edge of the hand facing the lens.',
    },
    recommendedFocalMm: [85, 135],
    recommendedLens: '85–135mm macro/portrait (f/4.0–f/5.6)',
    cameraAngle: 'Eye-level',
  },
  {
    id: 'editorial-seated-lean',
    slug: 'editorial-seated-lean',
    title: 'Apple-Box & Stool Diagonal Lean',
    environment: 'studio',
    subjectCount: 'solo',
    category: 'editorial',
    difficulty: 'Advanced',
    framing: 'seated',
    silhouetteId: 'editorial-seated-lean',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/editorial-seated-lean.svg',
    photoFocalPoint: 'center 22%',
    environmentTips: [
      'Use a minimalist studio stool or stacked full apple boxes on a seamless sweep so clean negative space emphasizes angular limb geometry.',
      'Angle a hard gridded key or crisp stripbox 60° off-axis to carve dramatic editorial contrast across tailoring.',
    ],
    directorCues: [
      'Perch on the very front edge of the stool—never sink back into the chair.',
      'Extend one leg diagonally toward the lower corner of the frame and tuck the other heel under.',
      'Rest one forearm gently across your knee and lean your chest 15 degrees toward my lens.',
    ],
    whyItWorks:
      'Leaning forward activates posture, adds strong diagonal flow, and brings the face closer to the key light.',
    mistakeVsFix: {
      mistake:
        'Pointing both knees straight at the camera, which foreshortens thighs unflatteringly.',
      fix: 'Turn knees 45° to the side and extend the lower leg along a diagonal.',
    },
    recommendedFocalMm: [50, 85],
    recommendedLens: '50–85mm (f/5.6–f/8.0)',
    cameraAngle: 'Slightly above',
  },
  {
    id: 'editorial-triangle-power',
    slug: 'editorial-triangle-power',
    title: 'Sculpted Triangle Arm & Power Stance',
    environment: 'outdoor',
    subjectCount: 'solo',
    category: 'editorial',
    difficulty: 'Intermediate',
    framing: 'full-body',
    silhouetteId: 'editorial-triangle-power',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/editorial-triangle-power.jpg',
    photoFocalPoint: 'center 18%',
    environmentTips: [
      'Frame against bold modern concrete, steel walkways, or minimalist sky horizons so negative space amplifies the angular silhouette.',
      'Shoot from waist-to-knee height on a 35mm lens during crisp late-afternoon directional sunlight for magazine stature.',
    ],
    directorCues: [
      'Plant your feet wider than shoulder-width and pop your weight sharply into your right hip.',
      'Rest the back of one hand lightly on your hip bone so your elbow carves a crisp triangle of negative space.',
      'Drop your expression to a calm, confident gaze right down the barrel of the lens.',
    ],
    whyItWorks:
      'Strong geometric limb triangles paired with a low camera angle create unmistakable magazine authority.',
    mistakeVsFix: {
      mistake:
        'Pointing the elbow straight at the lens, which foreshortens the arm awkwardly.',
      fix: 'Angle the elbow slightly backward at 45° so the entire arm line reads cleanly in silhouette.',
    },
    recommendedFocalMm: [35, 50],
    recommendedLens: '35–50mm prime (f/2.8–f/4.0)',
    cameraAngle: 'Low angle',
  },
  {
    id: 'editorial-archway-stride',
    slug: 'editorial-archway-stride',
    title: 'Mid-Stride Street Lookbook Turn',
    environment: 'outdoor',
    subjectCount: 'solo',
    category: 'editorial',
    difficulty: 'Advanced',
    framing: 'full-body',
    silhouetteId: 'editorial-archway-stride',
    silhouetteSvgPath: 'M60,30',
    photoUrl: '/images/poses/editorial-archway-stride.svg',
    photoFocalPoint: 'center 18%',
    environmentTips: [
      'Align street crosswalks, glass colonnades, or sunlit alley shadows as crisp leading lines behind the stride.',
      'Use 1/640s+ shutter speed and shoot low from hip level while the subject steps diagonally across bright directional side light.',
    ],
    directorCues: [
      'Take one crisp, oversized runway step diagonally across the street so your coat tails catch motion.',
      'Let your trailing arm swing slightly back to open a clean gap between elbow and waist.',
      'Snap your chin smoothly back toward my lens right as your front heel lands.',
    ],
    whyItWorks:
      'Captured mid-stride momentum brings coats and garments to life while asymmetric leg triangles look authentically candid.',
    mistakeVsFix: {
      mistake:
        'Shuffling tiny cautious steps straight at the lens, which makes the walk look hesitant and stiff.',
      fix: 'Commit to one confident long stride diagonally across the frame and repeat 4–5 passes in burst mode.',
    },
    recommendedFocalMm: [35, 50],
    recommendedLens: '35–50mm (f/2.8)',
    cameraAngle: 'Low angle',
  },
] as const;
