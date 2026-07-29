import {
  ActivityIndicator,
  Pressable,
  Text,
  type PressableProps,
} from 'react-native';

type Variant = 'primary' | 'secondary' | 'ghost';

type ButtonProps = Omit<PressableProps, 'children'> & {
  label: string;
  variant?: Variant;
  loading?: boolean;
};

const variantClasses: Record<Variant, { container: string; text: string }> = {
  primary: {
    container: 'bg-primary',
    text: 'text-text-primary font-semibold',
  },
  secondary: {
    container: 'bg-surface border border-primary/40',
    text: 'text-text-primary font-semibold',
  },
  ghost: {
    container: 'bg-transparent',
    text: 'text-text-muted font-medium',
  },
};

export function Button({
  label,
  variant = 'primary',
  loading = false,
  disabled,
  className,
  ...rest
}: ButtonProps & { className?: string }) {
  const styles = variantClasses[variant];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      className={`min-h-[52px] items-center justify-center rounded-pill px-6 ${styles.container} ${
        isDisabled ? 'opacity-50' : 'active:opacity-90'
      } ${className ?? ''}`}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color="#f0f4fa" />
      ) : (
        <Text className={`text-[16px] ${styles.text}`}>{label}</Text>
      )}
    </Pressable>
  );
}
