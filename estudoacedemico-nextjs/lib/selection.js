'use client';
import { createContext } from 'react';

// Discos selecionados para gerar o link temporário (compartilhado entre as abas).
export const SelectionContext = createContext({ selected: new Set(), toggle: () => {} });
