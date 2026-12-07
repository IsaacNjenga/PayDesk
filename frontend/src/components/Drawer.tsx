import React from "react";

import { Drawer } from "antd";

type DrawerComponentProps = {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  title?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
};

const DrawerComponent: React.FC<DrawerComponentProps> = ({
  open,
  setOpen,
  title,
  children,
}) => {
  return (
    <>
      <Drawer
        title={title || ""}
        placement="right"
        size={550}
        onClose={() => setOpen(false)}
        open={open}
      >
        {children}
      </Drawer>
    </>
  );
};

export default DrawerComponent;
