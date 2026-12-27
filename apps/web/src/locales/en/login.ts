import type zhTW from "../zh-TW/login";

export default {
  field: {
    name: "Name",
    email: "Email",
    password: "Password",
  },
  validation: {
    nameMin: "Name must be at least 2 characters",
    emailInvalid: "Invalid email address",
    passwordMin: "Password must be at least 8 characters",
  },
  submitting: "Submitting...",
  signIn: {
    title: "Welcome Back",
    submit: "Sign In",
    success: "Sign in successful",
    switchToSignUp: "Need an account? Sign Up",
  },
  signUp: {
    title: "Create Account",
    submit: "Sign Up",
    success: "Sign up successful",
    switchToSignIn: "Already have an account? Sign In",
  },
} satisfies typeof zhTW;
