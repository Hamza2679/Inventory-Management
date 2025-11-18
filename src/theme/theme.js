import { createTheme } from '@mui/material/styles';

const primaryColor = '#0CC7E8';

export const lightTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: primaryColor,
    },
    background: {
      default: '#ffffff',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#ffffff',
          color: primaryColor,
          boxShadow: 'none',
          borderBottom: '1px solid rgba(0, 0, 0, 0.12)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0px 2px 8px rgba(12, 199, 232, 0.1)',
          borderRadius: 16,
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 12,
          padding: '12px 32px',
          fontWeight: 600,
          boxShadow: '0px 2px 4px rgba(12, 199, 232, 0.3)',
          '&:hover': {
            boxShadow: '0px 4px 8px rgba(12, 199, 232, 0.4)',
          },
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 12,
            backgroundColor: '#f5f5f5',
            '& fieldset': {
              border: 'none',
            },
            '&:hover fieldset': {
              border: '1px solid rgba(0, 0, 0, 0.23)',
            },
            '&.Mui-focused fieldset': {
              border: `2px solid ${primaryColor}`,
            },
          },
        },
      },
    },
    MuiFloatingActionButton: {
      styleOverrides: {
        root: {
          backgroundColor: primaryColor,
          color: '#ffffff',
          boxShadow: '0px 4px 8px rgba(12, 199, 232, 0.3)',
          '&:hover': {
            backgroundColor: '#0ab8d4',
            boxShadow: '0px 6px 12px rgba(12, 199, 232, 0.4)',
          },
        },
      },
    },
  },
});

export const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: primaryColor,
    },
    background: {
      default: '#121212',
      paper: '#1E1E1E',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#1E1E1E',
          color: primaryColor,
          boxShadow: 'none',
          borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundColor: '#1E1E1E',
          boxShadow: '0px 2px 8px rgba(12, 199, 232, 0.2)',
          borderRadius: 16,
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 12,
          padding: '12px 32px',
          fontWeight: 600,
          boxShadow: '0px 2px 4px rgba(12, 199, 232, 0.3)',
          '&:hover': {
            boxShadow: '0px 4px 8px rgba(12, 199, 232, 0.4)',
          },
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 12,
            backgroundColor: '#2A2A2A',
            '& fieldset': {
              border: '1px solid #404040',
            },
            '&:hover fieldset': {
              border: '1px solid #404040',
            },
            '&.Mui-focused fieldset': {
              border: `2px solid ${primaryColor}`,
            },
          },
          '& .MuiInputLabel-root': {
            color: '#808080',
          },
        },
      },
    },
    MuiFloatingActionButton: {
      styleOverrides: {
        root: {
          backgroundColor: primaryColor,
          color: '#ffffff',
          boxShadow: '0px 4px 8px rgba(12, 199, 232, 0.3)',
          '&:hover': {
            backgroundColor: '#0ab8d4',
            boxShadow: '0px 6px 12px rgba(12, 199, 232, 0.4)',
          },
        },
      },
    },
  },
});

