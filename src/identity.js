import { acceptInvite, handleAuthCallback, login, logout, updateUser } from '@netlify/identity';

export async function getActivation() {
  if (!/(?:^|[&#])(?:invite_token|recovery_token)=/.test(location.hash)) return null;
  const callback = await handleAuthCallback();
  return callback?.type === 'invite' || callback?.type === 'recovery' ? callback : null;
}

export async function setActivationPassword(callback, password) {
  if (callback.type === 'invite') {
    const user = await acceptInvite(callback.token, password);
    if (user.email) await login(user.email, password);
  } else {
    await updateUser({ password });
  }
}

export { logout as logoutIdentity };
