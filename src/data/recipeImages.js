export const RECIPE_IMAGES = {
  'chicken-adobo': require('../../assets/recipes/chicken-adobo.jpg'),
  'pork-giniling': require('../../assets/recipes/pork-giniling.jpg'),
  'ginisang-munggo': require('../../assets/recipes/ginisang-munggo.jpg'),
  'tortang-talong': require('../../assets/recipes/tortang-talong.jpg'),
  'paksiw-na-isda': require('../../assets/recipes/paksiw-na-isda.jpg'),
  'tinolang-manok': require('../../assets/recipes/tinolang-manok.jpg'),
  'ginisang-repolyo': require('../../assets/recipes/ginisang-repolyo.jpg'),
  'pritong-isda': require('../../assets/recipes/pritong-isda.jpg'),
  'crispy-tokwa-toyo-mansi': require('../../assets/recipes/crispy-tokwa-toyo-mansi.jpg'),
  'tokwat-baboy': require('../../assets/recipes/tokwat-baboy.jpg'),
  'ginisang-ampalaya-egg': require('../../assets/recipes/ginisang-ampalaya-egg.jpg'),
  tapsilog: require('../../assets/recipes/tapsilog.jpg'),
  hotsilog: require('../../assets/recipes/hotsilog.jpg'),
  bangsilog: require('../../assets/recipes/bangsilog.jpg'),
  'sinangag-at-itlog': require('../../assets/recipes/sinangag-at-itlog.jpg'),
  champorado: require('../../assets/recipes/champorado.jpg'),
  lugaw: require('../../assets/recipes/lugaw.jpg'),
  'arroz-caldo': require('../../assets/recipes/arroz-caldo.jpg'),
  'pritong-saging': require('../../assets/recipes/pritong-saging.jpg'),
  turon: require('../../assets/recipes/turon.jpg'),
  'banana-cue': require('../../assets/recipes/banana-cue.jpg'),
  maruya: require('../../assets/recipes/maruya.jpg'),
  'ginataang-bilo-bilo': require('../../assets/recipes/ginataang-bilo-bilo.jpg'),
  'maja-blanca': require('../../assets/recipes/maja-blanca.jpg'),
  biko: require('../../assets/recipes/biko.jpg'),
  puto: require('../../assets/recipes/puto.jpg'),
  'cassava-cake': require('../../assets/recipes/cassava-cake.jpg'),
  'mango-graham-float': require('../../assets/recipes/mango-graham-float.jpg'),
  'lumpiang-shanghai-bites': require('../../assets/recipes/lumpiang-shanghai-bites.jpg'),
  'calamansi-honey-cooler': require('../../assets/recipes/calamansi-honey-cooler.jpg'),
  'nilagang-gulay': require('../../assets/recipes/nilagang-gulay.jpg'),
  'sinigang-na-bangus': require('../../assets/recipes/sinigang-na-bangus.jpg'),
  'dorm-style-sopas': require('../../assets/recipes/dorm-style-sopas.jpg'),
};

export function getRecipeImageSource(recipe) {
  if (!recipe) return RECIPE_IMAGES['chicken-adobo'];
  if (recipe.id && RECIPE_IMAGES[recipe.id]) {
    return RECIPE_IMAGES[recipe.id];
  }
  if (typeof recipe.image === 'number') {
    return recipe.image;
  }
  if (typeof recipe.image === 'string' && recipe.image.trim()) {
    return { uri: recipe.image };
  }
  return RECIPE_IMAGES['chicken-adobo'];
}

