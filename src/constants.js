export const DDRAGON_VERSION = '16.2.1';
export const DDRAGON_BASE_URL = 'https://ddragon.leagueoflegends.com/cdn';

export const getSummonerSpellUrl = (id) =>
    id ? `${DDRAGON_BASE_URL}/${DDRAGON_VERSION}/img/spell/${id}.png` : '';

export const getItemUrl = (id) =>
    id ? `${DDRAGON_BASE_URL}/${DDRAGON_VERSION}/img/item/${id}.png` : '';

export const getChampionIconUrl = (champName) => {
    if (!champName) return '';
    const normalizedName = champName.replace(/\s/g, '');
    return `${DDRAGON_BASE_URL}/${DDRAGON_VERSION}/img/champion/${normalizedName}.png`;
};

export const getChampionLoadingUrl = (id) =>
    id ? `${DDRAGON_BASE_URL}/img/champion/loading/${id}_0.jpg` : '';

export const getChampionSplashUrl = (id) =>
    id ? `${DDRAGON_BASE_URL}/img/champion/splash/${id}_0.jpg` : '';
