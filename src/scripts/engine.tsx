import {
  RenderLeafProps,
  RenderElementProps,
  ReactEditor,
  useSlateStatic,
  useSelected,
  useSlateSelection,
} from "slate-react";
import { createContext, useContext } from "react";
import { acrossCells, tableContext } from "./tables";
import { Editor, Transforms } from "slate";
import { Icon, Button as FormaButton } from "@anish-thapa4/forma";
import { noteIcons } from "./noteIcons";
import Button from "@/src/Components/MTComps/Button";
import { normalizeLinkUrl } from "./urls";
/** Apply independent marks so underline and strikethrough can coexist. */
export const renderLeaf = ({ attributes, children, leaf }: RenderLeafProps) => {
  const lines = [leaf.underline && "underline", leaf.strike && "line-through"].filter(Boolean);
  return (
    <span
      {...attributes}
      style={{
        fontWeight: leaf.bold ? 700 : undefined,
        fontStyle: leaf.italic ? "italic" : undefined,
        textDecorationLine: lines.join(" ") || undefined,
      }}
    >
      {leaf.highlight ? <mark>{leaf.code ? <code>{children}</code> : children}</mark>
        : leaf.code ? <code>{children}</code> : children}
    </span>
  );
};

export {
  isMarkActive,
  isBlockActive,
  toggleBlock,
  toggleList,
  toggleHeading,
  clearFormat,
  changeIndent,
} from "./formatting";

/* This is for the other format, may cause error(by Chat)*/
interface BlockWrapperProps extends RenderElementProps {
  children: React.ReactNode;
}

/**
 * Wrap children with element indentation and alignment; the active renderer does not use this wrapper.
 */
export const BlockWrapper = ({ element, children }: BlockWrapperProps) => {
  const indent = element.indent || 0;
  const align = element.align || "left";
  const style: React.CSSProperties = {
    paddingLeft: indent > 0 ? `${indent * 24}px` : undefined,
    textAlign: align !== "left" ? align : undefined,
  };
  return <div style={style}>{children}</div>;
};

const Rectangle = createContext<Set<RenderElementProps["element"]> | undefined>(undefined);

function TableContents({
  table,
  children,
}: {
  table: RenderElementProps["element"];
  children: React.ReactNode;
}) {
  const editor = useSlateStatic();
  const selection = useSlateSelection();
  const ctx = selection && acrossCells(editor) ? tableContext(editor) : undefined;
  const region = ctx?.table === table ? ctx.regions["Merge selection"] : undefined;
  const cells = region && new Set(region.parts.map((part) => part.cell));
  return (
    <Rectangle.Provider value={cells}>
      <div className="note-table-scroll" data-rectangle={!!cells || undefined}>
        <table data-attributes={table.frontMatter}>
          {table.frontMatter && <thead contentEditable={false}><tr><th>Attribute</th><th>Value</th></tr></thead>}
          <tbody>{children}</tbody>
        </table>
      </div>
    </Rectangle.Provider>
  );
}

/**
 * Render supported Slate block and link elements, including interactive task checkboxes.
 */
export const RenderElement = (
  props: RenderElementProps & {
    onEditLink?: () => void;
    onTableMenu?: (button: HTMLButtonElement, table: RenderElementProps["element"]) => void;
  },
) => {
  const { children, element } = props;
  const attributes = {
    ...props.attributes,
    style:
      element.type === "link"
        ? undefined
        : {
            marginLeft: element.indent ? `${element.indent * 24}px` : undefined,
            textAlign: element.align,
          },
  };
  const editor = useSlateStatic();
  const selected = useSelected();
  const rectangle = useContext(Rectangle);
  /**
   * Choose the HTML element and interaction handlers for the current Slate element type.
   */
  const innerEle = () => {
    switch (element.type) {
      case "icon":
        return (
          <span {...attributes} className="note-icon">
            <span contentEditable={false}>
              <Icon name={noteIcons[element.icon!]} size="1em" label={element.icon} />
            </span>
            {children}
          </span>
        );
      case "link":
        return (
          <a
            {...attributes}
            href={normalizeLinkUrl(element.url || "") || undefined}
            target="_blank"
            rel="noopener noreferrer"
            title="Click to edit; ⌘/Ctrl-click to open"
            className="underline decoration-accent underline-offset-2 cursor-pointer hover:bg-accent/20 rounded-sm"
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey) return;
              event.preventDefault();
              const path = ReactEditor.findPath(editor, element);
              Transforms.select(editor, Editor.range(editor, path));
              props.onEditLink?.();
            }}
          >
            {children}
          </a>
        );
      case "summary":
        return (
          <section {...attributes} className="note-summary" aria-label="Summary">
            <span contentEditable={false} className="summary-heading">
              <Icon name="lucide:sparkles" size={16} />
              Summary
            </span>
            {children}
          </section>
        );
      case "table":
        return (
          <div {...attributes} className="note-table">
            <TableContents table={element}>{children}</TableContents>
            <div contentEditable={false} className="table-rail">
              <FormaButton
                variant="icon"
                aria-label="Table actions"
                aria-haspopup="menu"
                onMouseDown={(event) => event.preventDefault()}
                onClick={(event) => props.onTableMenu?.(event.currentTarget, element)}
              >
                <Icon name="lucide:ellipsis" size={20} />
              </FormaButton>
            </div>
          </div>
        );
      case "table-row":
        return <tr {...attributes}>{children}</tr>;
      case "table-cell":
        return (
          <td
            {...attributes}
            hidden={element.covered}
            rowSpan={element.rowSpan}
            colSpan={element.colSpan}
            data-active={(rectangle?.has(element) ?? selected) || undefined}
          >
            {children}
          </td>
        );
      case "quote":
        return <blockquote {...attributes}>{children}</blockquote>;
      case "code-block":
        return <pre {...attributes} data-language={element.language}><code>{children}</code></pre>;
      case "heading-four":
        return <h4 {...attributes}>{children}</h4>;
      case "heading-five":
        return <h5 {...attributes}>{children}</h5>;
      case "heading-six":
        return <h6 {...attributes}>{children}</h6>;
      case "paragraph":
        return <p {...attributes}>{children}</p>;
      case "heading-one":
        return (
          <h1 {...attributes} className="text-3xl font-bold">
            {children}
          </h1>
        );

      case "heading-two":
        return (
          <h2 {...attributes} className="text-2xl font-bold">
            {children}
          </h2>
        );

      case "heading-three":
        return (
          <h3 {...attributes} className="text-xl font-bold">
            {children}
          </h3>
        );

      case "numbered-list":
        return (
          <ol {...attributes} className="list-decimal pl-6">
            {children}
          </ol>
        );

      case "letter-list":
        return (
          <ol {...attributes} type="a" className="list-[lower-alpha] pl-6">
            {children}
          </ol>
        );

      case "bulleted-list":
        return (
          <ul {...attributes} className="list-disc pl-6">
            {children}
          </ul>
        );

      case "task-list":
        return (
          <ul {...attributes} className="task-list">
            {children}
          </ul>
        );

      case "list-item":
        return <li {...attributes}>{children}</li>;

      case "task-item":
        return (
          <li {...attributes} className="space-x-2">
            <span
              contentEditable={false}
              onMouseDown={(event) => event.preventDefault()}
              className="inline-flex align-middle"
            >
              <Button
                icon={element.checked ? "mdi:radio-button-checked" : "mdi:radio-button-unchecked"}
                action={() => {
                  const path = ReactEditor.findPath(editor, element);
                  Transforms.setNodes(editor, { checked: !element.checked }, { at: path });
                }}
                type="normal"
                tooltip={element.checked ? "Mark incomplete" : "Mark complete"}
              />
            </span>
            <span className={element.checked ? "line-through" : ""}>{children}</span>
          </li>
        );
      default:
        return <p {...attributes}>{children}</p>;
    }
  };
  return innerEle();
};
