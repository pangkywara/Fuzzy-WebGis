import { useState, useRef, forwardRef, useImperativeHandle } from 'react';
import { motion, useAnimation } from 'motion/react';

/**
 * Animated Map Pin icon — pulses on hover
 * Inspired by AnimateIcons (https://animateicons.in)
 */
export const AnimatedMapPin = forwardRef(({ size = 24, color = 'currentColor', className = '' }, ref) => {
  const controls = useAnimation();

  useImperativeHandle(ref, () => ({
    startAnimation: () => controls.start({ scale: [1, 1.2, 1], transition: { duration: 0.5 } }),
    stopAnimation: () => controls.stop(),
  }));

  return (
    <motion.svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      className={className}
      animate={controls}
      whileHover={{ scale: 1.15, transition: { duration: 0.2 } }}
    >
      <motion.path
        d="M128 24C85.5 24 52 57.5 52 100c0 56 76 124 76 124s76-68 76-124c0-42.5-33.5-76-76-76z"
        fill={color}
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      />
      <motion.circle
        cx="128"
        cy="100"
        r="24"
        fill="white"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.4, duration: 0.3, type: 'spring' }}
      />
    </motion.svg>
  );
});

/**
 * Animated Save / Floppy disk icon — draws in on mount, bounces on hover
 */
export const AnimatedSave = forwardRef(({ size = 20, color = 'currentColor', className = '' }, ref) => {
  const controls = useAnimation();

  useImperativeHandle(ref, () => ({
    startAnimation: () => controls.start({ rotate: [0, -10, 10, 0], transition: { duration: 0.4 } }),
    stopAnimation: () => controls.stop(),
  }));

  return (
    <motion.svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      stroke={color}
      strokeWidth="16"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      animate={controls}
      whileHover={{ y: -2, transition: { duration: 0.15 } }}
    >
      <motion.path
        d="M216 91.3V208a8 8 0 01-8 8H48a8 8 0 01-8-8V48a8 8 0 018-8h116.7a8 8 0 015.6 2.3l43.4 43.4a8 8 0 012.3 5.6z"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
      <motion.path
        d="M80 216v-72a8 8 0 018-8h80a8 8 0 018 8v72"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.3, duration: 0.4 }}
      />
      <motion.line
        x1="152"
        y1="40"
        x2="152"
        y2="88"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.5, duration: 0.3 }}
      />
    </motion.svg>
  );
});

/**
 * Animated Loading spinner — continuous rotation
 */
export const AnimatedSpinner = ({ size = 24, color = '#818cf8', className = '' }) => (
  <motion.svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 256 256"
    fill="none"
    stroke={color}
    strokeWidth="20"
    strokeLinecap="round"
    className={className}
    animate={{ rotate: 360 }}
    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
  >
    <motion.path
      d="M128 32a96 96 0 0185.8 52.9"
      initial={{ pathLength: 0.3 }}
      animate={{ pathLength: [0.3, 0.8, 0.3] }}
      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
    />
  </motion.svg>
);

/**
 * Animated Plus icon — rotates in on mount
 */
export const AnimatedPlus = ({ size = 20, color = 'currentColor', className = '' }) => (
  <motion.svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 256 256"
    fill="none"
    stroke={color}
    strokeWidth="20"
    strokeLinecap="round"
    className={className}
    initial={{ rotate: -90, opacity: 0 }}
    animate={{ rotate: 0, opacity: 1 }}
    transition={{ duration: 0.4, type: 'spring' }}
  >
    <line x1="128" y1="40" x2="128" y2="216" />
    <line x1="40" y1="128" x2="216" y2="128" />
  </motion.svg>
);

AnimatedMapPin.displayName = 'AnimatedMapPin';
AnimatedSave.displayName = 'AnimatedSave';
