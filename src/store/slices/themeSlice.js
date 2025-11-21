import { createSlice } from '@reduxjs/toolkit';

const getInitialTheme = () => {
  // Always start with light theme for better visibility
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark') {
    // Only use dark if explicitly saved, otherwise default to light
    return savedTheme;
  }
  return 'light'; // Default to light theme
};

const themeSlice = createSlice({
  name: 'theme',
  initialState: {
    mode: getInitialTheme(),
  },
  reducers: {
    toggleTheme: (state) => {
      state.mode = state.mode === 'light' ? 'dark' : 'light';
      localStorage.setItem('theme', state.mode);
    },
    setTheme: (state, action) => {
      state.mode = action.payload;
      localStorage.setItem('theme', action.payload);
    },
  },
});

export const { toggleTheme, setTheme } = themeSlice.actions;
export default themeSlice.reducer;

