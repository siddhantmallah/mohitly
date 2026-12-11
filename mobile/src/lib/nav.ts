import { router } from 'expo-router';

/** Close a modal screen; falls back to Today when it was opened directly (deep link or web refresh). */
export const closeModal = () => (router.canGoBack() ? router.back() : router.replace('/'));
