import React, { useState, useEffect } from 'react';
import {
  TextField,
  InputAdornment,
  IconButton,
  Box,
  Typography,
  LinearProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  Visibility,
  VisibilityOff,
  CheckCircle,
  Cancel,
} from '@mui/icons-material';
import {
  validatePassword,
  getPasswordStrength,
  getPasswordStrengthLabel,
  getPasswordStrengthColor,
  checkPasswordRequirements,
} from '../utils/passwordValidator';

const SPECIAL_CHARS_TEXT = "One special character (!@#$%^&*()_+-=[]{};':\"|,.<>?)";

const PasswordInput = ({
  value,
  onChange,
  label = 'Password',
  name = 'password',
  required = false,
  showStrength = true,
  showRequirements = true,
  error = false,
  helperText = '',
  disabled = false,
  fullWidth = true,
  ...otherProps
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [validation, setValidation] = useState({ valid: false, errors: [] });
  const [strength, setStrength] = useState(0);
  const [requirements, setRequirements] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false,
  });

  useEffect(() => {
    if (value) {
      const validationResult = validatePassword(value);
      setValidation(validationResult);
      setStrength(getPasswordStrength(value));
      setRequirements(checkPasswordRequirements(value));
    } else {
      setValidation({ valid: false, errors: [] });
      setStrength(0);
      setRequirements({
        length: false,
        uppercase: false,
        lowercase: false,
        number: false,
        special: false,
      });
    }
  }, [value]);

  const handleChange = (e) => {
    onChange(e);
  };

  const strengthColor = getPasswordStrengthColor(strength);
  const strengthLabel = getPasswordStrengthLabel(strength);
  const hasError = error || (!validation.valid && value.length > 0);
  const displayHelperText = helperText || (hasError && validation.errors.length > 0 ? validation.errors[0] : '');

  return (
    <Box>
      <TextField
        fullWidth={fullWidth}
        label={label}
        name={name}
        type={showPassword ? 'text' : 'password'}
        value={value}
        onChange={handleChange}
        required={required}
        disabled={disabled}
        error={hasError}
        helperText={displayHelperText}
        inputProps={{ maxLength: 128 }}
        InputProps={{
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                onClick={() => setShowPassword(!showPassword)}
                edge="end"
                aria-label="toggle password visibility"
              >
                {showPassword ? <VisibilityOff /> : <Visibility />}
              </IconButton>
            </InputAdornment>
          ),
        }}
        {...otherProps}
      />

      {showStrength && value && (
        <Box sx={{ mt: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
            <LinearProgress
              variant="determinate"
              value={(strength / 4) * 100}
              color={strengthColor}
              sx={{
                flexGrow: 1,
                height: 6,
                borderRadius: 3,
              }}
            />
            <Typography variant="caption" color="text.secondary" sx={{ minWidth: 60 }}>
              {strengthLabel}
            </Typography>
          </Box>
        </Box>
      )}

      {showRequirements && value && (
        <Box sx={{ mt: 1 }}>
          <List dense sx={{ py: 0 }}>
            <ListItem sx={{ py: 0.5, px: 0 }}>
              <ListItemIcon sx={{ minWidth: 32 }}>
                {requirements.length ? (
                  <CheckCircle color="success" fontSize="small" />
                ) : (
                  <Cancel color="error" fontSize="small" />
                )}
              </ListItemIcon>
              <ListItemText
                primary="At least 8 characters (max 128)"
                primaryTypographyProps={{
                  variant: 'caption',
                  color: requirements.length ? 'text.secondary' : 'error',
                }}
              />
            </ListItem>
            <ListItem sx={{ py: 0.5, px: 0 }}>
              <ListItemIcon sx={{ minWidth: 32 }}>
                {requirements.uppercase ? (
                  <CheckCircle color="success" fontSize="small" />
                ) : (
                  <Cancel color="error" fontSize="small" />
                )}
              </ListItemIcon>
              <ListItemText
                primary="One uppercase letter"
                primaryTypographyProps={{
                  variant: 'caption',
                  color: requirements.uppercase ? 'text.secondary' : 'error',
                }}
              />
            </ListItem>
            <ListItem sx={{ py: 0.5, px: 0 }}>
              <ListItemIcon sx={{ minWidth: 32 }}>
                {requirements.lowercase ? (
                  <CheckCircle color="success" fontSize="small" />
                ) : (
                  <Cancel color="error" fontSize="small" />
                )}
              </ListItemIcon>
              <ListItemText
                primary="One lowercase letter"
                primaryTypographyProps={{
                  variant: 'caption',
                  color: requirements.lowercase ? 'text.secondary' : 'error',
                }}
              />
            </ListItem>
            <ListItem sx={{ py: 0.5, px: 0 }}>
              <ListItemIcon sx={{ minWidth: 32 }}>
                {requirements.number ? (
                  <CheckCircle color="success" fontSize="small" />
                ) : (
                  <Cancel color="error" fontSize="small" />
                )}
              </ListItemIcon>
              <ListItemText
                primary="One number"
                primaryTypographyProps={{
                  variant: 'caption',
                  color: requirements.number ? 'text.secondary' : 'error',
                }}
              />
            </ListItem>
            <ListItem sx={{ py: 0.5, px: 0 }}>
              <ListItemIcon sx={{ minWidth: 32 }}>
                {requirements.special ? (
                  <CheckCircle color="success" fontSize="small" />
                ) : (
                  <Cancel color="error" fontSize="small" />
                )}
              </ListItemIcon>
              <ListItemText
                primary={SPECIAL_CHARS_TEXT}
                primaryTypographyProps={{
                  variant: 'caption',
                  color: requirements.special ? 'text.secondary' : 'error',
                }}
              />
            </ListItem>
          </List>
        </Box>
      )}
    </Box>
  );
};

export default PasswordInput;
