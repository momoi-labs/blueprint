use ratatui::{buffer::Buffer, layout::Rect, widgets::Widget};
use tui_kiso::{Button, ButtonState, ComponentFrame, Field, FormField, Input, Theme};

#[test]
fn composed_widgets_keep_the_ratatui_fallback() {
    let t = Theme::truecolor(kiso_tokens::GOLD_LIGHT);
    let mut frame = ComponentFrame::new(60, 12);
    let mut expected = Buffer::empty(frame.area);
    let button = Button::new(&t, "Save").state(ButtonState::Focus);
    let at = Rect::new(2, 1, 12, 3);
    button.render(at, &mut expected);
    frame.draw(button, at);
    let input = Input::new(&t, "registry/image").cursor(3).focused(true);
    let at = Rect::new(1, 5, 30, 3);
    input.render(at, &mut expected);
    frame.draw(input, at);
    for field in [
        Field::switch("Alerts").on(true),
        Field::checkbox("Notify"),
        Field::text("URL", "https://"),
    ] {
        let view = FormField::new(&t, &field).focused(true);
        let at = Rect::new(2, 8, 48, 3);
        view.render(at, &mut expected);
        frame.draw(view, at);
        assert_eq!(&*frame, &expected);
    }
    assert_eq!(frame.into_buffer(), expected);
}

#[cfg(feature = "graphics")]
#[test]
fn overlay_and_resize_never_reveal_the_old_label_or_secret() {
    use tui_kiso::PasswordInput;
    let t = Theme::truecolor(kiso_tokens::GOLD_DARK);
    let mut frame = ComponentFrame::new(48, 10);
    frame.draw(Button::new(&t, "<Save & close>"), Rect::new(1, 1, 24, 3));
    frame.draw(
        PasswordInput::new(&t, "abcd1234").focused(true),
        Rect::new(1, 5, 30, 3),
    );
    let svg = frame.svg(&t, [9., 18.]);
    assert!(svg.contains("&lt;Save &amp; close&gt;"));
    assert!(!svg.contains("abcd1234"));
    frame.set_string(7, 2, "Overlaid", t.strong());
    let svg = frame.svg(&t, [10., 20.]);
    assert!(!svg.contains("Save &amp; close"));
    assert!(svg.contains("Overlaid"));
    frame.resize(Rect::new(0, 0, 3, 2));
    assert!(!frame.svg(&t, [0., 0.]).contains("close"));
}

#[cfg(feature = "graphics")]
#[test]
fn moving_the_viewport_keeps_text_and_vector_rules_aligned() {
    let t = Theme::truecolor(kiso_tokens::GOLD_LIGHT);
    let draw = |x, y| {
        let mut frame = ComponentFrame::new(18, 4);
        frame.resize(Rect::new(x, y, 18, 4));
        frame.set_string(x, y, "══┄┄", t.text());
        frame.draw(Button::new(&t, "Save"), Rect::new(x, y + 1, 12, 3));
        let mut text = Buffer::empty(Rect::new(0, 0, 18, 4));
        (&frame).render(text.area, &mut text);
        (text, frame.svg(&t, [9., 18.]))
    };
    let (text, svg) = draw(7, 8);
    assert_eq!(text[(0, 0)].symbol(), "═");
    assert!(!svg.contains(['═', '┄']));
    assert_eq!((text, svg), draw(0, 0));
}

#[cfg(feature = "graphics")]
#[test]
fn plots_keep_gaps_and_the_inspected_sample() {
    use tui_kiso::{Chart, Series};
    let t = Theme::truecolor(kiso_tokens::GOLD_DARK);
    let mut frame = ComponentFrame::new(70, 20);
    let chart = Chart::new(&t, "Load")
        .series([Series::new("a", [Some(1.), None, Some(2.)])])
        .inspect(2);
    let plot = chart.draw_in(frame.area, &mut frame);
    assert!(plot.width > 40);
    assert_eq!(
        frame[(plot.right() - 1, plot.y)].bg,
        t.color(t.tokens().selected)
    );
    let svg = frame.svg(&t, [9., 18.]);
    assert_eq!(svg.matches("<circle").count(), 3);
    assert!(!svg.contains("NaN"));
    let png = tui_kiso::graphics::Rasterizer::default()
        .png(&svg, 630, 360)
        .unwrap();
    assert_eq!(&png[..8], b"\x89PNG\r\n\x1a\n");
}

#[cfg(feature = "graphics")]
#[test]
fn masked_controls_keep_the_surface_under_their_margins() {
    use ratatui::style::{Color, Style};
    use tui_kiso::{ButtonVariant, Checkbox, Switch};
    fn check(t: &Theme, surface: Color, widget: impl tui_kiso::Component, expected: &str) {
        let mut frame = ComponentFrame::new(30, 8);
        let screen = frame.area;
        frame.set_style(screen, Style::new().bg(surface));
        frame.draw(widget, Rect::new(2, 2, 24, 3));
        assert!(frame.svg(t, [9., 18.]).contains(expected));
    }
    let t = Theme::truecolor(kiso_tokens::GOLD_DARK);
    let surface = Color::Rgb(0x12, 0x34, 0x56);
    for variant in [ButtonVariant::Primary, ButtonVariant::Ghost] {
        check(&t, surface, Button::new(&t, "Save").variant(variant),
            r##"<rect x="18.00" y="36.00" width="72.00" height="54.00" fill="#123456"/>"##);
    }
    check(&t, surface, Checkbox::new(&t, "Alerts", true),
        r##"<rect x="18.00" y="36.00" width="18.00" height="18.00" fill="#123456"/>"##);
    check(&t, surface, Switch::new(&t, true),
        r##"<rect x="18.00" y="36.00" width="36.00" height="18.00" fill="#123456"/>"##);
    let t = Theme::xterm_256(kiso_tokens::GOLD_DARK);
    check(&t, Color::Indexed(25), Switch::new(&t, true),
        r##"<rect x="18.00" y="36.00" width="36.00" height="18.00" fill="#005faf"/>"##);
}

#[cfg(feature = "graphics")]
#[test]
fn collapsed_and_undersized_controls_stay_in_their_area() {
    use tui_kiso::{Checkbox, Switch};
    let t = Theme::truecolor(kiso_tokens::GOLD_DARK);
    let mut frame = ComponentFrame::new(20, 8);
    frame.set_string(2, 1, "│", t.text());
    for area in [Rect::new(3, 1, 12, 0), Rect::new(3, 1, 0, 3)] {
        let before = frame.svg(&t, [9., 18.]);
        frame.draw(Button::new(&t, "Save"), area);
        frame.draw(Switch::new(&t, true), area);
        frame.draw(Checkbox::new(&t, "", true), area);
        assert_eq!(frame.svg(&t, [9., 18.]), before);
    }
    for (button, height) in [(true, 2), (false, 1)] {
        let area = Rect::new(3, 1, 1, height);
        let mut frame = ComponentFrame::new(20, 8);
        frame.set_string(2, 1, "│", t.text());
        let before = (*frame).clone();
        if button {
            frame.draw(Button::new(&t, "Save"), area);
        } else {
            frame.draw(Switch::new(&t, true), area);
        }
        for at in frame.area.positions().filter(|at| !area.contains(*at)) {
            assert_eq!(frame[at], before[at]);
        }
        let svg = frame.svg(&t, [9., 18.]);
        let bounds = format!(r#"<rect x="27.00" y="18.00" width="9.00" height="{:.2}" fill="#, f32::from(height) * 18.);
        assert!(svg.contains(&bounds), "{svg}");
    }
    for focused in [false, true] {
        frame.draw(Checkbox::new(&t, "", true).focused(focused), Rect::new(3, 1, 2, 1));
        assert_eq!(frame[(2, 1)].symbol(), "│");
    }
}

#[cfg(feature = "graphics")]
#[test]
fn plots_handle_nonfinite_samples_and_extreme_ranges() {
    use tui_kiso::{Chart, Series, Sparkline};
    let t = Theme::truecolor(kiso_tokens::GOLD_DARK);
    let mut frame = ComponentFrame::new(70, 20);
    let values = [Some(-f64::MAX), Some(0.), Some(f64::MAX), Some(f64::NAN), Some(f64::INFINITY)];
    frame.draw(Chart::new(&t, "Load").series([Series::new("a", values)]), Rect::new(0, 0, 70, 18));
    frame.draw(Sparkline::new(&t, values), Rect::new(1, 19, 5, 1));
    let svg = frame.svg(&t, [9., 18.]);
    assert!(!svg.contains("NaN"), "{svg}");
    assert!(svg.contains(r#"d="M9.00 358.00L20.25 351.00L31.50 344.00"#), "{svg}");
}
