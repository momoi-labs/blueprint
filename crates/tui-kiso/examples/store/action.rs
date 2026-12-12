#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Route {
    Login,
    Overview,
    Products,
    Detail,
    Edit,
    Create,
    Charts,
    Reports,
    Report,
}

impl Route {
    pub fn name(self) -> &'static str {
        match self {
            Self::Login => "Sign in",
            Self::Overview => "Overview",
            Self::Products | Self::Detail | Self::Edit | Self::Create => "Products",
            Self::Charts => "Charts",
            Self::Reports | Self::Report => "Reports",
        }
    }

    pub fn nav(self) -> Self {
        match self {
            Self::Detail | Self::Edit | Self::Create => Self::Products,
            Self::Report => Self::Reports,
            page => page,
        }
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Plot {
    Orders,
    Stock,
    Monthly,
}

impl Plot {
    pub fn slot(self) -> usize {
        match self {
            Self::Orders => 0,
            Self::Stock => 1,
            Self::Monthly => 2,
        }
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Panel {
    Orders,
    Shipping,
    Attention,
    Categories,
    Stock,
    Systems,
}

impl Panel {
    pub(super) fn min(self) -> u8 {
        match self {
            Self::Orders | Self::Stock => 4,
            Self::Shipping | Self::Categories => 3,
            Self::Attention | Self::Systems => 12,
        }
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Action {
    Go(Route),
    Home,
    Sidebar,
    Account,
    Theme,
    Light(bool),
    SystemTheme,
    SignOut,
    Help,
    Close,
    Mode,
    #[cfg(feature = "graphics")]
    GraphicsLost,
    GraphicsUnavailable,
    Range,
    Preset(usize),
    RangeField(usize),
    RangeApply,
    RangeReset,
    RangeCalendar(usize),
    PickDay(usize),
    Zones,
    ZoneQuery,
    Zone(usize),
    BackToRange,
    Pause,
    Refresh,
    PickDate(Plot),
    Expand(Plot),
    Exact(Plot),
    Search,
    Clear,
    AllProducts,
    Warning(usize),
    Product(usize),
    Tab(usize),
    ProductField(usize),
    Save,
    Discard,
    Leave,
    Month(usize),
    Sales,
    Method,
    Export,
    Panel(Panel),
    PaneDrag(Panel),
    ResizePanel(Panel),
    SignIn,
    LoginField(usize),
    LoginHelp,
    TogglePassword,
    ResetPassword,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Overlay {
    Drawer,
    Account,
    Theme,
    Help,
    Range,
    Calendar(usize),
    Zones,
    Leave(Route),
    Reset,
}
