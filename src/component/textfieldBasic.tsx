import React, { useState, useEffect, useRef } from 'react';
import {
  FormControl,
  TextField,
  FormHelperText,
  IconButton,
  InputAdornment,
} from '@mui/material';
import { Controller, Control, FieldErrors, ControllerRenderProps, ControllerFieldState } from 'react-hook-form';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';

interface TextfieldBasicProps {
  label: string;
  control: Control<any>;
  name: string;
  isRequired?: boolean;
  isShrink?: boolean;
  placeholder?: string;
  handleChange?: (val: string) => void;
  errors?: FieldErrors;
  isPassword?: boolean;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  isAutoComplete?: boolean;
  isAutoFocus?: boolean;
  size?: 'medium' | 'small';
  defaultValue?: string;
  type?: string;
  InputProps?: any;
}

const TextfieldBasic: React.FC<TextfieldBasicProps> = ({
  label,
  isRequired = false,
  control,
  name,
  isShrink = false,
  placeholder = '',
  isPassword = false,
  isDisabled = false,
  isReadOnly = false,
  isAutoComplete = false,
  isAutoFocus = false,
  size = 'medium',
  defaultValue = '',
  handleChange,
  type,
  InputProps,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleTogglePassword = () => setShowPassword((prev) => !prev);

  useEffect(() => {
    if (isAutoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isAutoFocus]);

  return (
    <FormControl fullWidth>
      <Controller
        defaultValue={defaultValue}
        control={control}
        name={name}
        rules={{
          required: isRequired ? `${label} is required` : false,
        }}
        render={({ field, fieldState }: { field: ControllerRenderProps<any, string>; fieldState: ControllerFieldState }) => (
          <TextField
            inputRef={inputRef}
            disabled={isDisabled}
            InputProps={{
              readOnly: isReadOnly,
              endAdornment: isPassword ? (
                <InputAdornment position="end">
                  <IconButton onClick={handleTogglePassword} edge="end">
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ) : null,
              ...InputProps,
            }}
            value={field.value || ''}
            label={isRequired ? `${label} *` : label}
            onChange={(event) => {
              if (handleChange) handleChange(event.target.value);
              field.onChange(event.target.value);
            }}
            placeholder={placeholder}
            error={fieldState.invalid}
            type={isPassword && !showPassword ? 'password' : type || 'text'}
            helperText={fieldState.error?.message || ''}
            InputLabelProps={{ shrink: isShrink }}
            autoComplete={isAutoComplete ? '' : 'off'}
            size={size}
          />
        )}
      />
    </FormControl>
  );
};

export default TextfieldBasic;