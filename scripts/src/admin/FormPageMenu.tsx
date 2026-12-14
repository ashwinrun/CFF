import React from "react";
import { NavLink } from "react-router-dom";

function FormPageMenu({
  formId,
  onDuplicate = null,
  onDelete = null,
  onExport = null,
  ItemComponent = props => <div>{props.children}</div>
}) {
  function Item({ icon, to = null, text, onClick = null }) {
    if (onClick) {
      return (
        <a
          href="#"
          onClick={e => {
            e.preventDefault();
            onClick();
          }}
        >
          <ItemComponent>
            <span className={icon} style={{ marginRight: 10 }} />
            {text}
          </ItemComponent>
        </a>
      );
    }
    return (
      <NavLink to={to} activeClassName="active">
        <ItemComponent>
          <span className={icon} style={{ marginRight: 10 }} />
          {text}
        </ItemComponent>
      </NavLink>
    );
  }
  return (
    <div className="cff-form-menu" data-testid="form-page-menu">
      <Item icon="oi oi-pencil" text="Edit" to={`/admin/${formId}/edit/`} />
      <Item icon="oi oi-eye" text="View" to={`/v2/forms/${formId}/`} />
      <Item
        icon="oi oi-spreadsheet"
        text="Responses"
        to={`/admin/${formId}/responses/`}
      />
      <Item
        icon="oi oi-share-boxed"
        text="Share"
        to={`/admin/${formId}/share/`}
      />
      {onExport && (
        <Item
          onClick={() => onExport()}
          icon="oi oi-data-transfer-download"
          text="Export"
        />
      )}
      {onExport && (
        <Item
          onClick={() => onDuplicate()}
          icon="oi oi-plus"
          text="Duplicate"
        />
      )}
      {onDelete && (
        <Item onClick={() => onDelete()} icon="oi oi-trash" text="Delete" />
      )}
    </div>
  );
}
export default FormPageMenu;
