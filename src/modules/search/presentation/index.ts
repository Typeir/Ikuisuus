/**
 * @fileoverview Search presentation layer barrel
 * @module modules/search/presentation/index
 * @author Typeir
 * @version 1.0.0
 * @since 2026-07-22
 */

export { ArchivistPanel } from './ArchivistPanel/ArchivistPanel';
export { FeaturedGrid } from './FeaturedGrid/FeaturedGrid';
export { typeIconMap } from './atoms/iconMap';
export { MatchSnippet } from './atoms/MatchSnippet';
export { MetaTrail } from './atoms/MetaTrail';
export { ResultThumb } from './atoms/ResultThumb';
export { ResultTitle } from './atoms/ResultTitle';
export { TypeSigil } from './atoms/TypeSigil';
export { AspectSuggestions } from './SearchBar/AspectSuggestions';
export { SearchBar } from './SearchBar/SearchBar';
export { useAspectAutocomplete } from './SearchBar/useAspectAutocomplete';
export type { PickedAspect } from './SearchBar/useAspectAutocomplete';
export { SearchField } from './SearchField/SearchField';
export type { SearchFieldProps } from './SearchField/SearchField';
export { SearchResultList } from './SearchResultList/SearchResultList';
export { SearchResultRow } from './SearchResultRow/SearchResultRow';

