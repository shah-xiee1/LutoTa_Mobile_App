import React from 'react';
import { CookbookScreen } from './CookbookScreen';

export const FavoritesScreen = (props) => {
  return <CookbookScreen {...props} initialSubTab="favorites" />;
};
