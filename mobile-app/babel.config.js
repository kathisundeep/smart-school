module.exports = function(api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      'react-native-reanimated/plugin',
      [
        'module-resolver',
        {
          root: ['./'],
          alias: {
            '@': './src',
            '@/components': './src/components',
            '@/screens': './src/screens',
            '@/stores': './src/stores',
            '@/utils': './src/utils',
            '@/services': './src/services',
            '@/config': './src/config',
            '@/types': './src/types',
            '@/hooks': './src/hooks',
          },
        },
      ],
    ],
  };
};