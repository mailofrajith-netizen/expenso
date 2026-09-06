import 'package:flutter/material.dart';

class CustomTextField extends StatelessWidget {
  final TextEditingController controller;
  final String label;
  final String? errorText;
  final String? Function(String?)? validator;
  final TextInputType? keyboardType;
  final bool obscureText;
  final Widget? suffix;
  final int? maxLines;
  final int? maxLength;
  final bool readOnly;
  final VoidCallback? onTap;
  final String? hintText;

  const CustomTextField({
    super.key,
    required this.controller,
    required this.label,
    this.errorText,
    this.validator,
    this.keyboardType,
    this.obscureText = false,
    this.suffix,
    this.maxLines   = 1,
    this.maxLength,
    this.readOnly   = false,
    this.onTap,
    this.hintText,
  });

  @override
  Widget build(BuildContext context) {
    return TextFormField(
      controller:   controller,
      obscureText:  obscureText,
      keyboardType: keyboardType,
      maxLines:     obscureText ? 1 : maxLines,
      maxLength:    maxLength,
      readOnly:     readOnly,
      onTap:        onTap,
      validator:    validator,
      decoration: InputDecoration(
        labelText:   label,
        hintText:    hintText,
        errorText:   errorText,
        suffixIcon:  suffix,
        border:      OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
        filled:      true,
        fillColor:   Theme.of(context).colorScheme.surface,
      ),
    );
  }
}
