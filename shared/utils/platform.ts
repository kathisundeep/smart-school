export interface PlatformInfo {
  isWeb: boolean;
  isMobile: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isCapacitor: boolean;
  isServer: boolean;
}

export function getPlatformInfo(): PlatformInfo {
  if (typeof window === 'undefined') {
    // Server-side
    return {
      isWeb: false,
      isMobile: false,
      isIOS: false,
      isAndroid: false,
      isCapacitor: false,
      isServer: true,
    };
  }

  const isCapacitor = !!(window as any).Capacitor;
  const platform = (window as any).Capacitor?.getPlatform?.() || 'web';
  
  return {
    isWeb: !isCapacitor || platform === 'web',
    isMobile: isCapacitor && (platform === 'ios' || platform === 'android'),
    isIOS: platform === 'ios',
    isAndroid: platform === 'android',
    isCapacitor,
    isServer: false,
  };
}

export const platform = getPlatformInfo();