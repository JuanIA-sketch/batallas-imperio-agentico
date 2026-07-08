import * as THREE from 'three';

/**
 * Helpers de animación compartidos por Player y BossNPC.
 * Los clips SIEMPRE se buscan por nombre (regla del proyecto), con fallback
 * opcional porque los packs difieren en el set exacto (esqueletos: 95 clips,
 * aventureros: 76).
 */

/**
 * Reproduce un clip una sola vez (LoopOnce + clamp) con crossfade desde la
 * acción actual, y avisa al terminar. Devuelve la acción creada (la nueva
 * "acción activa" del personaje) o null si no existe el clip.
 */
export function playOneShot({
  mixer,
  clips,
  name,
  fallbackName = null,
  fromAction = null,
  fade = 0.25,
  onFinish = null,
}) {
  const clip =
    THREE.AnimationClip.findByName(clips, name) ??
    (fallbackName && THREE.AnimationClip.findByName(clips, fallbackName));

  if (!clip) {
    console.warn(`animator: clip "${name}" (y fallback) no encontrado`);
    onFinish?.();
    return null;
  }

  const action = mixer.clipAction(clip);
  action.reset();
  action.setLoop(THREE.LoopOnce, 1);
  action.clampWhenFinished = true; // sostiene el último frame hasta el fade de salida
  if (fromAction && fromAction !== action) {
    action.crossFadeFrom(fromAction, fade, false);
  }
  action.play();

  if (onFinish) {
    const handler = (e) => {
      if (e.action !== action) return;
      mixer.removeEventListener('finished', handler);
      onFinish(action);
    };
    mixer.addEventListener('finished', handler);
  }

  return action;
}

/**
 * Vuelve a un loop (p. ej. Idle) con crossfade desde la acción actual.
 * Devuelve la acción del loop.
 */
export function crossFadeToLoop(loopAction, fromAction, fade = 0.25) {
  loopAction.reset();
  loopAction.setLoop(THREE.LoopRepeat, Infinity);
  if (fromAction && fromAction !== loopAction) {
    loopAction.crossFadeFrom(fromAction, fade, false);
  }
  loopAction.play();
  return loopAction;
}
