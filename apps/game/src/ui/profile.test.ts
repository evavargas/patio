import { describe, expect, it } from 'vitest';
import { closeProfile, openProfile } from '../game-actions';
import { useGameStore } from '../game-store';

describe('perfil', () => {
  it('se abre solo desde el patio y al volver pide el foco del boton', () => {
    useGameStore.setState({ screen: 'challenge' });
    openProfile();
    expect(useGameStore.getState().screen).toBe('challenge');
    useGameStore.setState({ screen: 'yard' });
    openProfile();
    expect(useGameStore.getState().screen).toBe('profile');
    closeProfile();
    expect(useGameStore.getState()).toMatchObject({ screen: 'yard', focusProfileButton: true });
  });
});
