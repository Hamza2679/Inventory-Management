import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider, useSelector } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { store } from './store/store';
import App from './App';
import { lightTheme, darkTheme } from './theme/theme';
import ErrorBoundary from './components/ErrorBoundary';

const ThemeWrapper = ({ children }) => {
  const themeMode = useSelector((state) => state.theme.mode);
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
};

const ThemedApp = () => {
  return (
    <Provider store={store}>
      <ThemeWrapper>
        <App />
      </ThemeWrapper>
    </Provider>
  );
};

const rootElement = document.getElementById('root');
if (!rootElement) {
  if (import.meta.env.DEV) {
    console.error('Root element not found!');
  }
} else {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <ErrorBoundary>
        <BrowserRouter>
          <ThemedApp />
        </BrowserRouter>
      </ErrorBoundary>
    </React.StrictMode>
  );
}

