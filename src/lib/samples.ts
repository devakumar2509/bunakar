/**
 * Demo samples. Photos are openly licensed from Wikimedia Commons (credits
 * below and in README). Weaver names in the voice notes are fictional.
 */
export type Sample = {
  id: string;
  src: string;
  label: string;
  credit: string;
  voice: { lang: string; text: string };
};

export const SAMPLES: Sample[] = [
  {
    id: "folded",
    src: "/samples/sambalpuri-folded.jpg",
    label: "Folded saree on a chair",
    credit: "Photo: Nayansatya, CC BY 3.0, via Wikimedia Commons",
    voice: {
      lang: "or-IN",
      text: "ମୋ ନାମ କୁନି ମେହେର। ମୁଁ ବରଗଡ଼ ଜିଲ୍ଲାର ବିଜେପୁରରୁ। ଏହା ସମ୍ବଲପୁରୀ ବନ୍ଧ କପା ଶାଢ଼ୀ। ଏହାକୁ ବୁଣିବାକୁ ୧୦ ଦିନ ଲାଗିଲା।",
    },
  },
  {
    id: "bomkai",
    src: "/samples/bomkai-border.jpg",
    label: "Bomkai border close-up",
    credit: "Photo: Nayansatya, CC BY-SA 3.0, via Wikimedia Commons",
    voice: {
      lang: "hi-IN",
      text: "मेरा नाम सुरेश मेहेर है। मैं सोनपुर से हूँ। यह बोमकाई सूती साड़ी है, इसे बुनने में 12 दिन लगे। मुझे इसके 4500 रुपये चाहिए।",
    },
  },
  {
    id: "drape",
    src: "/samples/sambalpuri-drape.jpg",
    label: "Saree worn outdoors",
    credit: "Photo: Rahul191313, CC BY-SA 4.0, via Wikimedia Commons",
    voice: {
      lang: "en-IN",
      text: "My name is Laxmi Bhoi from Barpali. This is a Sambalpuri bandha cotton saree with an orange border. It took 14 days on the loom.",
    },
  },
];

export const SPEECH_LANGS = [
  { code: "or-IN", label: "ଓଡ଼ିଆ", en: "Odia" },
  { code: "hi-IN", label: "हिन्दी", en: "Hindi" },
  { code: "en-IN", label: "English", en: "English" },
  { code: "bn-IN", label: "বাংলা", en: "Bengali" },
];
