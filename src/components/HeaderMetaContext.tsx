import React, { createContext, useContext } from 'react';

type HeaderInputs = {
  title: string;
  data: Record<string, unknown>;
};

type HeaderMetaContextValue = {
  caseInputs: HeaderInputs | null;
  setCaseInputs: (value: HeaderInputs | null) => void;
};

const HeaderMetaContext = createContext<HeaderMetaContextValue | null>(null);

export function HeaderMetaProvider({
  value,
  children
}: {
  value: HeaderMetaContextValue;
  children: React.ReactNode;
}) {
  return <HeaderMetaContext.Provider value={value}>{children}</HeaderMetaContext.Provider>;
}

export function useHeaderMeta() {
  return useContext(HeaderMetaContext);
}
