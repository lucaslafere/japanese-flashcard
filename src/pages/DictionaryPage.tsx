import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import type { AppData } from "../App";
import { KanjiGrid } from "../components/KanjiGrid";
import { QuickAddModal } from "../components/QuickAddModal";
import { Layout } from "../components/Layout";
import {
  resolveSet,
  type KanjiCard,
  type StudyListResult,
} from "../data/kanjiSets";
import type { Theme } from "../hooks/useTheme";
import styles from "./DictionaryPage.module.css";

interface DictionaryPageProps {
  theme: Theme;
  onToggleTheme: () => void;
  data: AppData;
  onAddToStudyList: (card: KanjiCard) => StudyListResult;
  onToggleStudyList: (card: KanjiCard) => StudyListResult;
  onAddCustomCard: (
    word: Pick<KanjiCard, "kanji" | "romaji" | "translation">,
  ) => boolean;
  onRemoveCustomCard: (card: KanjiCard) => void;
}

function toExportJson(cards: KanjiCard[]): string {
  return JSON.stringify(
    cards.map((card) => ({
      romaji: card.romaji,
      kanji: card.kanji,
      traducao: card.translation,
    })),
    null,
    2,
  );
}

export function DictionaryPage({
  theme,
  onToggleTheme,
  data,
  onAddToStudyList,
  onToggleStudyList,
  onAddCustomCard,
  onRemoveCustomCard,
}: DictionaryPageProps) {
  const { setId } = useParams<{ setId: string }>();
  const { studyCards } = data;
  const set = resolveSet(setId, data.sources);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [notice, setNotice] = useState<{
    message: string;
    kind: "success" | "info" | "error";
  } | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const handleAddToStudyList = (card: KanjiCard): StudyListResult => {
    const result = onAddToStudyList(card);
    const messages = {
      added: {
        message: "Kanji adicionado à lista de estudo.",
        kind: "success",
      },
      removed: {
        message: "Kanji removido da lista de estudo.",
        kind: "success",
      },
      duplicate: {
        message: "Este kanji já está na lista de estudo.",
        kind: "info",
      },
      error: {
        message: "Não foi possível salvar a lista de estudo.",
        kind: "error",
      },
    } as const;
    setNotice(messages[result]);
    window.setTimeout(() => setNotice(null), 2400);
    return result;
  };

  const handleToggleStudyList = (card: KanjiCard): StudyListResult => {
    const result = onToggleStudyList(card);
    const messages = {
      added: {
        message: "Kanji adicionado à lista de estudo.",
        kind: "success",
      },
      removed: {
        message: "Kanji removido da lista de estudo.",
        kind: "success",
      },
      duplicate: {
        message: "Este kanji já está na lista de estudo.",
        kind: "info",
      },
      error: {
        message: "Não foi possível salvar a lista de estudo.",
        kind: "error",
      },
    } as const;
    setNotice(messages[result]);
    window.setTimeout(() => setNotice(null), 2400);
    return result;
  };

  const showNotice = (
    message: string,
    kind: "success" | "info" | "error" = "success",
  ) => {
    setNotice({ message, kind });
    window.setTimeout(() => setNotice(null), 2400);
  };

  const copyCustomWords = async () => {
    const json = toExportJson(data.customCards);
    try {
      await navigator.clipboard.writeText(json);
      showNotice("JSON copiado! Agora é só colar na mensagem.");
    } catch {
      showNotice("Não foi possível copiar o JSON.", "error");
    }
  };

  useEffect(() => {
    if (isSearchOpen) {
      searchInputRef.current?.focus();
    }
  }, [isSearchOpen]);

  const filteredCards = useMemo(() => {
    if (!set) {
      return [];
    }

    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
      return set.cards;
    }

    return set.cards.filter(
      (card) =>
        card.kanji.includes(normalizedQuery) ||
        card.romaji.toLowerCase().includes(normalizedQuery) ||
        card.translation.toLowerCase().includes(normalizedQuery),
    );
  }, [set, query]);

  if (!set) {
    return (
      <Navigate
        to='/modo/dicionario/conjunto'
        replace
      />
    );
  }

  return (
    <Layout
      title='Dicionário'
      subtitle={`(${set.label})`}
      showBack
      backTo='/modo/dicionario/conjunto'
      theme={theme}
      onToggleTheme={onToggleTheme}
      hideThemeToggle={isSearchOpen}
      headerAction={
        isSearchOpen ? (
          <form
            className={styles.searchForm}
            onSubmit={(event) => event.preventDefault()}>
            <button
              type='button'
              className={styles.closeSearchButton}
              onClick={() => setIsSearchOpen(false)}
              aria-label='Fechar busca'>
              ×
            </button>
            <input
              type='search'
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder='Buscar kanji'
              aria-label='Buscar kanji'
              ref={searchInputRef}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setIsSearchOpen(false);
                }
              }}
              className={styles.searchInput}
            />
          </form>
        ) : (
          <button
            type='button'
            className={styles.searchButton}
            onClick={() => setIsSearchOpen(true)}
            aria-label='Abrir busca'
            title='Buscar kanji'>
            <span
              className={styles.searchIcon}
              aria-hidden='true'
            />
          </button>
        )
      }>
      <div className={styles.scrollArea}>
        {set.id === "custom" && (
          <div className={styles.customToolbar}>
            <p>
              Palavras salvas só neste aparelho. Toque em + para adicionar.
            </p>
            {data.customCards.length > 0 && (
              <button
                type='button'
                className={styles.copyButton}
                onClick={copyCustomWords}>
                Copiar JSON ({data.customCards.length})
              </button>
            )}
          </div>
        )}
        <KanjiGrid
          cards={filteredCards}
          columns={2}
          onSwipe={handleAddToStudyList}
          onToggleStudyList={handleToggleStudyList}
          studyCardIds={new Set(studyCards.map((card) => card.id))}
          progress={data.progress}
          onDelete={set.id === "custom" ? onRemoveCustomCard : undefined}
        />
      </div>
      <button
        type='button'
        className={styles.addFab}
        onClick={() => setIsAddOpen(true)}
        aria-label='Adicionar palavra em Minhas Palavras'
        title='Adicionar palavra'>
        +
      </button>
      {isAddOpen && (
        <QuickAddModal
          onClose={() => setIsAddOpen(false)}
          onSave={(word) => {
            const saved = onAddCustomCard(word);
            if (saved) {
              showNotice(`${word.kanji} salvo em Minhas Palavras.`);
            } else {
              showNotice("Não foi possível salvar a palavra.", "error");
            }
            return saved;
          }}
        />
      )}
      {notice && (
        <p
          className={`${styles.notice} ${styles[notice.kind]}`}
          role='status'
          aria-live='polite'>
          {notice.message}
        </p>
      )}
    </Layout>
  );
}
